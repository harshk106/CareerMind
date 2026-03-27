# 🧠 CareerMind — AI-Powered Career OS

> Know your market worth, find the right roles, and walk into every application prepared.

Built by an AI Engineer who got tired of bad job boards.

---

## What It Does

CareerMind is an agentic AI system that turns your resume into a structured profile, then scores real job listings against it — going far beyond keyword matching.

**Resume Parser → Job Discovery → Intelligent Scoring**

```
Your Resume (raw text)
        ↓
Claude extracts structured profile
(skills depth, seniority, domain expertise, gaps)
        ↓  
JSearch API fetches real jobs across LinkedIn, Indeed, Glassdoor
        ↓
Claude scores each job with deep technical reasoning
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
AI Layer        Claude API (claude-sonnet-4)     Reasoning engine
Job Data        JSearch API via RapidAPI          Real listings
UI              Streamlit                         Fast, clean
Language        Python 3.11+
```

---

## Getting Started

### Prerequisites
- Python 3.11+
- [Anthropic API Key](https://console.anthropic.com)
- [RapidAPI Key](https://rapidapi.com) → subscribe to JSearch (free tier)

### Installation

```bash
# Clone the repo
git clone https://github.com/harshk106/careermind.git
cd careermind

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Mac/Linux
# venv\Scripts\activate   # Windows

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env and add your API keys

# Run the app
streamlit run app.py
```

### Environment Variables

```env
ANTHROPIC_API_KEY=your_anthropic_api_key
RAPIDAPI_KEY=your_rapidapi_key
```

---

## Project Structure

```
careermind/
├── app.py                  # Streamlit UI
├── core/
│   ├── resume_parser.py    # Claude-powered resume → structured profile
│   ├── job_fetcher.py      # JSearch API → normalized job listings
│   └── job_scorer.py       # Claude-powered job scoring engine
├── data/
│   └── sample_resume.txt   # Sample resume for demo
├── requirements.txt
└── .env.example
```

---

## Roadmap

- [x] Resume Parser (Claude API)
- [x] Job Discovery (JSearch API)  
- [x] CareerFit Scoring Engine
- [ ] ATS Score Checker
- [ ] Resume Optimizer (per JD)
- [ ] Market Intelligence Dashboard
- [ ] Interview Prep Agent
- [ ] Application Tracker
- [ ] Email Notifications

---

## Built In Public

Following the build journey on [LinkedIn](https://linkedin.com/in/harsh-kumbhat-63235b207).

---

## Author

**Harsh Kumbhat** — AI Engineer building production agentic systems.  
Currently: Software Engineer (AI) @ HDFC AMC  
Stack: LangChain · LangGraph · RAG · AWS Bedrock · Python

[LinkedIn](https://linkedin.com/in/harsh-kumbhat-63235b207) · [GitHub](https://github.com/harshk106)

---

*CareerMind is a personal tool and open source project. Not affiliated with any job board or recruitment platform.*
