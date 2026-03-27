# 🧠 CareerMind — AI-Powered Career OS

> Know your market worth, find the right roles, and walk into every application prepared.

Built by an AI Engineer who got tired of bad job boards.

---

## What It Does

CareerMind is an agentic AI system that turns your resume into a structured profile, then scores real job listings against it — going far beyond keyword matching.

```
Your Resume (PDF or text)
        ↓
Local LLM (Ollama) extracts structured profile
(skills depth, seniority, domain expertise, gaps)
        ↓
JSearch API fetches real jobs across LinkedIn, Indeed, Glassdoor
        ↓
LLM scores each job with deep technical reasoning
(not keywords — actual fit, production experience, domain relevance)
        ↓
Ranked job feed with CareerFit scores, gaps, and positioning tips
```

---

## CareerFit Score

Every job gets a score out of 100:

| Dimension | Weight | What It Measures |
|---|---|---|
| Skills Match | 30% | Depth of tech stack alignment, not just keywords |
| Experience Alignment | 20% | Seniority fit, production vs. academic experience |
| Salary Fit | 20% | Role comp vs. your expectations |
| Location Match | 15% | City/remote preferences |
| Opportunity Quality | 10% | Freshness, company signal |
| Domain Bonus | 5% | Fintech/Enterprise AI expertise |

---

## Tech Stack

```
AI Layer        Ollama (local LLMs)              Runs 100% locally, no API costs
Job Data        JSearch API via RapidAPI          Real listings from LinkedIn, Indeed, Glassdoor
Frontend        Next.js 16 + Tailwind CSS         Dark UI, score rings, settings modal
Backend         FastAPI + Uvicorn                 REST API, PDF parsing, parallel scoring
Language        Python 3.11+ / TypeScript
```

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- [Ollama](https://ollama.com) installed and running locally
- [RapidAPI Key](https://rapidapi.com) → subscribe to JSearch (free tier)

### 1. Clone & install

```bash
git clone https://github.com/harshk106/careermind.git
cd careermind

# Python backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
pip install -r backend/requirements.txt

# Frontend
cd frontend
npm install
cd ..
```

### 2. Pull a local model

```bash
ollama pull qwen2.5:3b      # fast, recommended
# or
ollama pull llama3:instruct  # more capable, slower
```

### 3. Set up environment

```bash
cp .env.example .env
# Add your RapidAPI key to .env
```

### 4. Run

```bash
.\start.bat       # Windows — starts both servers
```

Or manually:

```bash
# Terminal 1 — Backend (port 8000)
uvicorn backend.main:app --reload --port 8000

# Terminal 2 — Frontend (port 3000)
cd frontend && npm run dev
```

Open **http://localhost:3000**

---

## Project Structure

```
careermind/
├── backend/
│   ├── main.py             # FastAPI app — parse, score, find-jobs endpoints
│   └── requirements.txt
├── core/
│   ├── resume_parser.py    # Ollama-powered resume → structured profile
│   ├── job_fetcher.py      # JSearch API → normalized job listings
│   └── job_scorer.py       # Ollama-powered job scoring engine (parallel)
├── frontend/
│   ├── app/                # Next.js app router
│   └── components/app/
│       ├── Navbar.tsx       # Top nav with tab switching
│       ├── SettingsModal.tsx # API keys + preferences
│       ├── ProfileTab.tsx   # Resume upload + profile display
│       ├── JobFeedTab.tsx   # Job feed with score rings + filters
│       └── InsightsTab.tsx  # Market analytics
├── data/
│   └── sample_resume.txt
├── .env.example
├── requirements.txt
└── start.bat               # One-click launch (Windows)
```

---

## Roadmap

- [x] Resume Parser (local LLM via Ollama)
- [x] Job Discovery (JSearch API)
- [x] CareerFit Scoring Engine (parallel scoring)
- [x] Next.js UI with dark theme + score rings
- [x] Settings modal with API key management
- [x] CSV export
- [ ] ATS Score Checker
- [ ] Resume Optimizer (per JD)
- [ ] Market Intelligence Dashboard
- [ ] Interview Prep Agent
- [ ] Application Tracker

---

## Author

**Harsh Kumbhat** — AI Engineer building production agentic systems.  
Currently: Software Engineer (AI) @ HDFC AMC  
Stack: LangChain · LangGraph · RAG · AWS Bedrock · Python

[LinkedIn](https://linkedin.com/in/harsh-kumbhat-63235b207) · [GitHub](https://github.com/harshk106)

---

*CareerMind is a personal tool and open source project. Not affiliated with any job board or recruitment platform.*
