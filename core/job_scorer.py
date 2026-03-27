"""
job_scorer.py
─────────────
Uses Claude to score each job against a candidate profile.
Goes beyond keyword matching — reasons about depth, domain fit,
production experience, and real seniority alignment.
"""

import json
import ollama
from pydantic import BaseModel
from typing import Optional
from concurrent.futures import ThreadPoolExecutor, as_completed
from core.job_fetcher import Job


# ── Scored Job Schema ─────────────────────────────────────────────────────────

class ScoreBreakdown(BaseModel):
    skills_match: int           # 0-30
    experience_alignment: int   # 0-20
    salary_fit: int             # 0-20
    location_fit: int           # 0-15
    opportunity_quality: int    # 0-10
    domain_bonus: int           # 0-5
    total: int                  # 0-100

class ScoredJob(BaseModel):
    job: Job
    score: int                          # 0-100 CareerFit score
    breakdown: ScoreBreakdown
    strengths: list[str]                # Why you'd get this job
    gaps: list[str]                     # What's missing
    positioning_tip: str                # How to frame yourself for THIS role
    apply_priority: str                 # "high" | "medium" | "low" | "skip"
    one_line_verdict: str               # Human-readable summary


# ── Scorer ────────────────────────────────────────────────────────────────────

class JobScorer:
    """
    Scores job listings against a candidate profile using Claude.

    Usage:
        scorer = JobScorer(api_key="sk-ant-...")
        scored_jobs = scorer.score_jobs(jobs, profile)
    """

    MODEL = "qwen2.5:3b"

    SYSTEM_PROMPT = """You are a senior technical recruiter and solutions architect.
Your job is to evaluate how well a candidate matches a job listing.

Critical rules:
- Reason about DEPTH of experience, not keyword presence
- Production experience at regulated/enterprise companies scores higher
- Penalize clear seniority mismatches (both over and under-qualified)
- Domain expertise match is a real signal (fintech AI ≠ generic SWE)
- Salary fit matters — don't recommend roles that clearly underpay

IMPORTANT — Gap Analysis Rules:
- A "gap" means something the JD requires that the candidate LACKS
- Do NOT flag a candidate's own skills as gaps
- If the candidate has LangChain/LangGraph in their profile, NEVER say they lack it
- Only flag something as a gap if it appears in the JD AND is absent from the candidate profile
- If a skill appears in the candidate profile, it is NOT a gap regardless of how the JD words it

Apply priority: "high" = 75+, "medium" = 55-74, "low" = 40-54, "skip" = <40

Respond with valid JSON only. No preamble, no markdown. Schema:
{
  "score": number (0-100),
  "breakdown": {
    "skills_match": number (0-30),
    "experience_alignment": number (0-20),
    "salary_fit": number (0-20),
    "location_fit": number (0-15),
    "opportunity_quality": number (0-10),
    "domain_bonus": number (0-5),
    "total": number (0-100)
  },
  "strengths": [string],
  "gaps": [string],
  "positioning_tip": string,
  "apply_priority": "high" | "medium" | "low" | "skip",
  "one_line_verdict": string
}"""

    def __init__(self, model: str = MODEL):
        self.model = model

    def _extract_json(self, raw: str) -> dict:
        """
        Robustly extract JSON from model response.
        Handles markdown fences, extra text, and whitespace.
        """
        text = raw.strip()

        if "```" in text:
            parts = text.split("```")
            text = parts[1] if len(parts) >= 2 else text
            lines = text.strip().splitlines()
            if lines and lines[0].lower().strip() in ("json", ""):
                text = "\n".join(lines[1:])
            text = text.strip()

        start = text.find("{")
        end = text.rfind("}") + 1
        if start == -1 or end == 0:
            raise ValueError(f"No JSON object found in response: {text[:200]}")

        json_str = text[start:end]
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            fixed = self._fix_truncated_json(json_str)
            return json.loads(fixed)

    def score_job(
        self,
        job: Job,
        profile: dict,
        salary_min_inr: Optional[float] = None,
        salary_max_inr: Optional[float] = None,
        preferred_locations: Optional[list[str]] = None
    ) -> ScoredJob:
        """Score a single job against a candidate profile."""

        # Extract skills list explicitly to prevent hallucination
        candidate_skills = [s['name'] for s in profile.get('core_skills', [])]
        skills_str = ", ".join(candidate_skills) if candidate_skills else "See profile"

        user_prompt = f"""
CANDIDATE PROFILE:
{json.dumps(profile, indent=2)}

CANDIDATE'S CONFIRMED SKILLS (do NOT flag any of these as gaps):
{skills_str}

SALARY EXPECTATIONS (INR per year):
Min: {salary_min_inr or 'Not specified'}
Max: {salary_max_inr or 'Not specified'}

PREFERRED LOCATIONS: {preferred_locations or ['Mumbai', 'Bangalore', 'Remote']}

JOB TO EVALUATE:
Title: {job.title}
Company: {job.company}
Location: {job.location} | Remote: {job.is_remote}
Employment Type: {job.employment_type}
Posted: {job.posted_date} ({job.days_old} days ago)
Salary: {job.salary_min} - {job.salary_max} {job.salary_currency}

JOB DESCRIPTION:
{job.description[:2500]}

Score this job against the candidate profile.
Remember: Only flag REAL gaps — things the JD requires that are genuinely absent from the candidate's profile.
"""

        response = ollama.chat(
            model=self.model,
            messages=[
                {"role": "system", "content": self.SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            options={"num_ctx": 4096, "temperature": 0}
        )

        raw = response["message"]["content"]
        data = self._extract_json(raw)

        # Recalculate total from components — model sometimes miscounts
        bd = data.get("breakdown", {})
        total = (
            int(bd.get("skills_match", 0)) +
            int(bd.get("experience_alignment", 0)) +
            int(bd.get("salary_fit", 0)) +
            int(bd.get("location_fit", 0)) +
            int(bd.get("opportunity_quality", 0)) +
            int(bd.get("domain_bonus", 0))
        )
        bd["total"] = total

        if total >= 75:
            priority = "high"
        elif total >= 55:
            priority = "medium"
        elif total >= 40:
            priority = "low"
        else:
            priority = "skip"

        return ScoredJob(
            job=job,
            score=total,
            breakdown=ScoreBreakdown(
                skills_match=int(bd.get("skills_match", 0)),
                experience_alignment=int(bd.get("experience_alignment", 0)),
                salary_fit=int(bd.get("salary_fit", 0)),
                location_fit=int(bd.get("location_fit", 0)),
                opportunity_quality=int(bd.get("opportunity_quality", 0)),
                domain_bonus=int(bd.get("domain_bonus", 0)),
                total=total
            ),
            strengths=data.get("strengths", []),
            gaps=data.get("gaps", []),
            positioning_tip=data.get("positioning_tip", ""),
            apply_priority=priority,
            one_line_verdict=data.get("one_line_verdict", "")
        )

    def score_jobs(
        self,
        jobs: list[Job],
        profile: dict,
        salary_min_inr: Optional[float] = None,
        salary_max_inr: Optional[float] = None,
        preferred_locations: Optional[list[str]] = None,
        max_jobs: int = 20
    ) -> list[ScoredJob]:
        """
        Score multiple jobs and return sorted by CareerFit score.
        Limits to max_jobs to manage API costs.
        """
        scored = []
        jobs_to_score = jobs[:max_jobs]

        with ThreadPoolExecutor(max_workers=3) as executor:
            futures = {
                executor.submit(
                    self.score_job, job, profile, salary_min_inr, salary_max_inr, preferred_locations
                ): job for job in jobs_to_score
            }
            for i, future in enumerate(as_completed(futures), 1):
                job = futures[future]
                print(f"[Scorer] Scored {i}/{len(jobs_to_score)}: {job.title} @ {job.company}")
                try:
                    scored.append(future.result())
                except Exception as e:
                    print(f"[Scorer] Failed to score {job.title}: {e}")

        # Sort by score descending
        scored.sort(key=lambda x: x.score, reverse=True)
        return scored
