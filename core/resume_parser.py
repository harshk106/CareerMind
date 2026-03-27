"""
resume_parser.py
────────────────
Uses Claude to extract a structured profile from raw resume text.
Returns a clean JSON profile that drives job matching and interview prep.
"""

import json
import ollama
from pydantic import BaseModel
from typing import Optional


# ── Structured output schema ──────────────────────────────────────────────────

class Skill(BaseModel):
    name: str
    level: str          # "expert" | "proficient" | "familiar"
    in_production: bool # did they use this in a real job?

class Experience(BaseModel):
    company: str
    title: str
    duration_months: Optional[int]
    highlights: list[str]
    tech_used: list[str]

class ParsedProfile(BaseModel):
    name: str
    email: str
    location: str
    years_of_experience: float
    seniority: str          # "junior" | "mid" | "senior" | "staff"
    target_titles: list[str]
    core_skills: list[Skill]
    experiences: list[Experience]
    domain_expertise: list[str]   # e.g. ["Fintech", "Regulated AI"]
    strengths: list[str]          # what makes this person stand out
    gaps: list[str]               # what's missing for AI/ML roles
    positioning_statement: str    # 2-line pitch for this candidate


# ── Parser ────────────────────────────────────────────────────────────────────

class ResumeParser:
    """
    Parses raw resume text into a structured profile using Claude.
    
    Usage:
        parser = ResumeParser(api_key="sk-ant-...")
        profile = parser.parse(resume_text)
    """

    MODEL = "qwen2.5:3b"

    SYSTEM_PROMPT = """You are a senior technical recruiter and solutions architect 
with deep expertise in AI/ML engineering roles.

Your job is to parse a resume and extract a structured profile.
Be precise, honest, and technically accurate.

Key rules:
- Distinguish production experience from academic/tutorial work
- Identify the REAL seniority level, not what the title says
- Flag genuine gaps for AI/ML roles honestly
- Extract domain expertise (regulated industries, enterprise AI, etc.)
- Suggest realistic target job titles based on actual experience

Always respond with valid JSON only. No preamble, no markdown, no explanation.
Match this exact schema:
{
  "name": string,
  "email": string,
  "location": string,
  "years_of_experience": number,
  "seniority": "junior" | "mid" | "senior" | "staff",
  "target_titles": [string],
  "core_skills": [{"name": string, "level": "expert"|"proficient"|"familiar", "in_production": bool}],
  "experiences": [{"company": string, "title": string, "duration_months": number, "highlights": [string], "tech_used": [string]}],
  "domain_expertise": [string],
  "strengths": [string],
  "gaps": [string],
  "positioning_statement": string
}"""

    def __init__(self, model: str = MODEL):
        self.model = model

    def _call(self, messages: list) -> str:
        response = ollama.chat(
            model=self.model,
            messages=messages,
            options={"num_ctx": 4096, "temperature": 0}
        )
        return response["message"]["content"].strip()

    @staticmethod
    def _fix_truncated_json(raw: str) -> str:
        open_braces = raw.count('{') - raw.count('}')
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

    def parse(self, resume_text: str) -> ParsedProfile:
        """
        Parse raw resume text → structured ParsedProfile.
        Raises ValueError if Ollama returns invalid JSON.
        """
        response = ollama.chat(
            model=self.model,
            messages=[
                {"role": "system", "content": self.SYSTEM_PROMPT},
                {"role": "user", "content": f"Parse this resume into the required JSON schema:\n\n{resume_text}"}
            ],
            options={"num_ctx": 4096, "temperature": 0}
        )

        raw = response["message"]["content"].strip()

        try:
            data = self._extract_json(raw)
            return ParsedProfile(**data)
        except Exception as e:
            raise ValueError(f"Failed to parse Ollama response: {e}\n\nRaw: {raw}")

    def parse_to_dict(self, resume_text: str) -> dict:
        """Convenience method — returns dict instead of Pydantic model."""
        return self.parse(resume_text).model_dump()
