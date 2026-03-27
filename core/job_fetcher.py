"""
job_fetcher.py
──────────────
Fetches real job listings from JSearch API (via RapidAPI).
Normalizes all jobs into a clean, consistent schema regardless of source.
Filters stale postings and irrelevant results automatically.
"""

import requests
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import Optional


# ── Normalized Job Schema ─────────────────────────────────────────────────────

class Job(BaseModel):
    id: str
    title: str
    company: str
    location: str
    is_remote: bool
    employment_type: str        # "FULLTIME" | "CONTRACTOR" | "PARTTIME"
    description: str
    salary_min: Optional[float]
    salary_max: Optional[float]
    salary_currency: str
    posted_date: str
    apply_url: str
    source: str                 # "linkedin" | "indeed" | "glassdoor" etc.
    days_old: int


# ── Fetcher ───────────────────────────────────────────────────────────────────

class JobFetcher:
    """
    Fetches and normalizes job listings from JSearch API.

    Usage:
        fetcher = JobFetcher(api_key="your_rapidapi_key")
        jobs = fetcher.fetch(query="AI Engineer", location="India", num_pages=2)
    """

    BASE_URL = "https://jsearch.p.rapidapi.com/search"
    HEADERS_TEMPLATE = {
        "x-rapidapi-host": "jsearch.p.rapidapi.com"
    }
    MAX_DAYS_OLD = 30   # Filter out jobs older than this

    def __init__(self, api_key: str):
        self.headers = {
            **self.HEADERS_TEMPLATE,
            "x-rapidapi-key": api_key
        }

    def fetch(
        self,
        query: str,
        location: str = "India",
        num_pages: int = 2,
        employment_types: str = "FULLTIME,CONTRACTOR"
    ) -> list[Job]:
        """
        Fetch jobs for a query + location.
        Returns normalized, filtered list of Job objects.
        """
        all_jobs = []

        for page in range(1, num_pages + 1):
            params = {
                "query": query,
                "location": location,
                "page": str(page),
                "num_pages": "1",
                "employment_types": employment_types,
                "date_posted": "month",         # Only last 30 days
                "remote_jobs_only": "false",
            }

            try:
                response = requests.get(
                    self.BASE_URL,
                    headers=self.headers,
                    params=params,
                    timeout=30
                )
                response.raise_for_status()
                data = response.json()

                raw_jobs = data.get("data") or []
                for raw in raw_jobs:
                    if not raw or not isinstance(raw, dict):
                        continue
                    job = self._normalize(raw)
                    if job and job.days_old <= self.MAX_DAYS_OLD:
                        all_jobs.append(job)

            except requests.exceptions.RequestException as e:
                print(f"[JobFetcher] API error on page {page}: {e}")
                continue

        # Deduplicate by job id
        seen = set()
        unique_jobs = []
        for job in all_jobs:
            if job.id not in seen:
                seen.add(job.id)
                unique_jobs.append(job)

        return unique_jobs

    # Too senior for a 1.5yr engineer
    SENIORITY_BLOCKLIST = [
        "senior", "sr.", "sr ", "lead", "manager", "director",
        "vp ", "vice president", "head of", "principal", "staff",
        "distinguished", "chief", "cto", "ceo",
    ]

    # Wrong role type — AI Engineer ≠ Data Scientist/Researcher
    ROLE_TYPE_BLOCKLIST = [
        "data scientist", "data science", "research scientist",
        "ml researcher", "research engineer", "data analyst",
        "business analyst", "computer vision", "nlp researcher",
        "deep learning researcher", "applied scientist",
        "quantitative analyst", "statistician", "bi developer",
        "data engineer",
    ]

    def _is_wrong_fit(self, job: "Job") -> bool:
        title_lower = job.title.lower()
        return (
            any(s in title_lower for s in self.SENIORITY_BLOCKLIST) or
            any(r in title_lower for r in self.ROLE_TYPE_BLOCKLIST)
        )

    def fetch_for_profile(self, profile: dict) -> list[Job]:
        """
        Fetch jobs tailored to a parsed profile.
        Runs multiple targeted searches and combines results.
        Filters out roles that are clearly too senior.
        """
        seniority = profile.get("seniority", "junior")
        location = profile.get("location", "India")

        level_prefix = {
            "junior": "Junior",
            "mid":    "",
            "senior": "Senior",
            "staff":  "Staff"
        }.get(seniority, "")

        queries = [
            "AI Engineer India",
            "LLM Engineer India",
            "Machine Learning Engineer India",
            "Generative AI Engineer Bangalore",
            "LangChain developer India",
            "Agentic AI developer India",
            "RAG engineer India",
        ]

        domain_expertise = profile.get("domain_expertise", [])
        if any("fintech" in d.lower() or "finance" in d.lower() for d in domain_expertise):
            queries.append("AI Engineer Fintech India")

        all_jobs = []
        seen_ids = set()

        for query in queries:
            fetched = self.fetch(query=query, location=location, num_pages=1)
            for job in fetched:
                if job.id not in seen_ids:
                    seen_ids.add(job.id)
                    all_jobs.append(job)

        filtered = [j for j in all_jobs if not self._is_wrong_fit(j)]
        removed = len(all_jobs) - len(filtered)
        if removed:
            print(f"[JobFetcher] Filtered out {removed} wrong-fit/too-senior roles")

        return filtered

    def _normalize(self, raw: dict) -> Optional[Job]:
        """Convert raw JSearch API response → clean Job object."""
        try:
            if not raw or not isinstance(raw, dict):
                print(f"[JobFetcher] Skipping invalid raw entry: {type(raw)} = {raw}")
                return None
            # Calculate days old from posted timestamp
            posted_ts = raw.get("job_posted_at_timestamp")
            days_old = 0
            posted_date = "Unknown"
            if posted_ts:
                posted_dt = datetime.fromtimestamp(posted_ts)
                days_old = (datetime.now() - posted_dt).days
                posted_date = posted_dt.strftime("%Y-%m-%d")

            # Salary extraction
            salary_min = raw.get("job_min_salary")
            salary_max = raw.get("job_max_salary")
            salary_currency = raw.get("job_salary_currency") or "INR"

            # Location
            city = raw.get("job_city") or ""
            country = raw.get("job_country") or ""
            location = f"{city}, {country}".strip(", ")

            return Job(
                id=raw.get("job_id", ""),
                title=raw.get("job_title", "Unknown Title"),
                company=raw.get("employer_name", "Unknown Company"),
                location=location or "India",
                is_remote=raw.get("job_is_remote", False),
                employment_type=raw.get("job_employment_type", "FULLTIME"),
                description=raw.get("job_description", "")[:3000],  # Cap length
                salary_min=salary_min,
                salary_max=salary_max,
                salary_currency=salary_currency,
                posted_date=posted_date,
                apply_url=raw.get("job_apply_link", ""),
                source=raw.get("job_publisher", "Unknown").lower(),
                days_old=days_old
            )
        except Exception as e:
            print(f"[JobFetcher] Failed to normalize job: {e}")
            return None
