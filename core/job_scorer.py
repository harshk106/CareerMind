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

    SYSTEM_PROMPT = """You are a senior technical recruiter scoring job-candidate fit.

SCORING RULES — follow these exactly:

skills_match (0-30):
  28-30 = 90%+ of required skills present AND used in production
  20-27 = most required skills present, minor gaps
  10-19 = partial match, several gaps
  0-9   = wrong tech stack entirely

experience_alignment (0-20):
  17-20 = seniority and YoE perfectly match role requirements
  12-16 = 1 level off (e.g. junior applying to mid)
  6-11  = 2 levels off or significant mismatch
  0-5   = completely wrong level (intern vs staff)

salary_fit (0-20):
  - If salary NOT disclosed: give exactly 13
  - If candidate expectation falls WITHIN job range: give 17-20
  - If gap is <20%: give 12-16
  - If gap is >50%: give 0-8

location_fit (0-15):
  13-15 = exact city match OR remote role
  8-12  = nearby city, candidate open to relocate
  0-7   = different country, no remote option

opportunity_quality (0-10):
  8-10 = posted <7 days ago, known company
  5-7  = posted 7-21 days ago
  0-4  = posted >21 days ago OR unknown company

domain_bonus (0-5):
  4-5 = candidate domain directly matches company domain
  2-3 = partial overlap
  0-1 = no overlap at all

GAP RULES:
- Only list something as a gap if the JD requires it AND it is absent from the candidate profile
- NEVER list a skill the candidate already has as a gap
- If no real gaps exist, return an empty array []

Respond with valid JSON only. No markdown, no explanation.
{
  "breakdown": {
    "skills_match": number,
    "experience_alignment": number,
    "salary_fit": number,
    "location_fit": number,
    "opportunity_quality": number,
    "domain_bonus": number
  },
  "strengths": [string],
  "gaps": [string],
  "positioning_tip": string,
  "one_line_verdict": string
}"""

    def __init__(self, model: str = MODEL):
        self.model = model

    @staticmethod
    def _fix_truncated_json(raw: str) -> str:
        open_braces   = raw.count('{') - raw.count('}')
        open_brackets = raw.count('[') - raw.count(']')
        return raw + (']' * open_brackets) + ('}' * open_braces)

    def _extract_json(self, raw: str) -> dict:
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
            return json.loads(self._fix_truncated_json(json_str))

    def _compute_skills_match(self, profile: dict, jd: str) -> tuple[int, list[str]]:
        """Compute skills_match in Python — don't trust the LLM for this."""
        candidate_skills = {s['name'].lower() for s in profile.get('core_skills', [])}
        jd_lower = jd.lower()
        matched = [s for s in candidate_skills if s in jd_lower]
        match_ratio = len(matched) / max(len(candidate_skills), 1)
        score = round(match_ratio * 30)
        score = max(5, min(score, 30))  # floor at 5 — always some transferable value
        missing = [s['name'] for s in profile.get('core_skills', []) if s['name'].lower() not in jd_lower]
        return score, missing

    def score_job(
        self,
        job: Job,
        profile: dict,
        salary_min_inr: Optional[float] = None,
        salary_max_inr: Optional[float] = None,
        preferred_locations: Optional[list[str]] = None
    ) -> ScoredJob:
        """Score a single job against a candidate profile."""

        candidate_skills = [s['name'] for s in profile.get('core_skills', [])]
        skills_str = ", ".join(candidate_skills) if candidate_skills else "None"
        exp_summary = "; ".join([
            f"{e['company']} ({e['title']}, {e.get('duration_months',0)//12}yr {e.get('duration_months',0)%12}mo)"
            for e in profile.get('experiences', [])[:3]
        ])

        # Compute skills match in Python — don't trust LLM for this
        skills_score, _ = self._compute_skills_match(profile, job.description)

        user_prompt = f"""CANDIDATE:
- Name: {profile.get('name')}
- Years of experience: {profile.get('years_of_experience')} years
- Seniority: {profile.get('seniority')}
- Location: {profile.get('location')}
- Skills: {skills_str}
- Experience: {exp_summary}
- Domain: {', '.join(profile.get('domain_expertise', []))}
- Salary expectation: {(salary_min_inr or 0)//100000}L - {(salary_max_inr or 0)//100000}L INR/year
- Preferred locations: {', '.join(preferred_locations or ['Mumbai', 'Bangalore', 'Remote'])}

JOB:
- Title: {job.title}
- Company: {job.company}
- Location: {job.location} | Remote: {job.is_remote}
- Posted: {job.days_old} days ago
- Salary: {f"{job.salary_currency} {job.salary_min:,.0f} - {job.salary_max:,.0f}" if job.salary_min else 'Not disclosed'}

JOB DESCRIPTION:
{job.description[:2000]}

NOTE: skills_match has already been computed as {skills_score}/30. Do NOT change it.
Only score: experience_alignment, salary_fit, location_fit, opportunity_quality, domain_bonus.
"""

        response = ollama.chat(
            model=self.model,
            messages=[
                {"role": "system", "content": self.SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            options={"num_ctx": 4096, "temperature": 0.1}
        )

        raw = response["message"]["content"]
        data = self._extract_json(raw)
        bd = data.get("breakdown", {})

        # Override skills_match with Python-computed value — LLM is unreliable for this
        bd["skills_match"] = skills_score
        total = (
            skills_score +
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
