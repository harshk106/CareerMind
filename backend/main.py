"""
CareerMind Backend — FastAPI
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import PyPDF2
import io

from core.resume_parser import ResumeParser
from core.job_fetcher import JobFetcher
from core.job_scorer import JobScorer

app = FastAPI(title="CareerMind API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request/Response Models ───────────────────────────────────────────────────

class ParseRequest(BaseModel):
    resume_text: str
    model: str = "qwen2.5:3b"

class ScoreRequest(BaseModel):
    profile: dict
    rapidapi_key: str
    model: str = "qwen2.5:3b"
    salary_min: float = 1400000
    salary_max: float = 2400000
    locations: list[str] = ["Mumbai", "Bangalore", "Remote"]
    max_jobs: int = 10


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.post("/api/parse-resume")
async def parse_resume(req: ParseRequest):
    try:
        parser = ResumeParser(model=req.model)
        profile = parser.parse_to_dict(req.resume_text)
        return {"profile": profile}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/parse-resume-file")
async def parse_resume_file(file: UploadFile = File(...), model: str = "qwen2.5:3b"):
    try:
        content = await file.read()
        if file.filename.endswith(".pdf"):
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            text = "\n".join(page.extract_text() for page in reader.pages)
        else:
            text = content.decode("utf-8")

        parser = ResumeParser(model=model)
        profile = parser.parse_to_dict(text)
        return {"profile": profile}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/find-jobs")
async def find_jobs(req: ScoreRequest):
    try:
        fetcher = JobFetcher(api_key=req.rapidapi_key)
        jobs = fetcher.fetch_for_profile(req.profile)

        scorer = JobScorer(model=req.model)
        scored = scorer.score_jobs(
            jobs=jobs,
            profile=req.profile,
            salary_min_inr=req.salary_min,
            salary_max_inr=req.salary_max,
            preferred_locations=req.locations,
            max_jobs=req.max_jobs,
        )

        return {
            "jobs": [
                {
                    "job": {
                        "id": sj.job.id,
                        "title": sj.job.title,
                        "company": sj.job.company,
                        "location": sj.job.location,
                        "is_remote": sj.job.is_remote,
                        "employment_type": sj.job.employment_type,
                        "salary_min": sj.job.salary_min,
                        "salary_max": sj.job.salary_max,
                        "salary_currency": sj.job.salary_currency,
                        "posted_date": sj.job.posted_date,
                        "apply_url": sj.job.apply_url,
                        "source": sj.job.source,
                        "days_old": sj.job.days_old,
                    },
                    "score": sj.score,
                    "breakdown": {
                        "skills_match": sj.breakdown.skills_match,
                        "experience_alignment": sj.breakdown.experience_alignment,
                        "salary_fit": sj.breakdown.salary_fit,
                        "location_fit": sj.breakdown.location_fit,
                        "opportunity_quality": sj.breakdown.opportunity_quality,
                        "domain_bonus": sj.breakdown.domain_bonus,
                        "total": sj.breakdown.total,
                    },
                    "strengths": sj.strengths,
                    "gaps": sj.gaps,
                    "positioning_tip": sj.positioning_tip,
                    "apply_priority": sj.apply_priority,
                    "one_line_verdict": sj.one_line_verdict,
                }
                for sj in scored
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/health")
def health():
    return {"status": "ok"}
