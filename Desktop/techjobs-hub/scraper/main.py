"""
TechJobs Hub — Scraper API
Almanya, Türkiye ve İngiltere'deki IT iş ilanlarını toplar.

Deploy: Railway / Render / VPS
Kurulum: pip install -r requirements.txt && playwright install chromium
Çalıştır: uvicorn main:app --host 0.0.0.0 --port 8000
"""

import asyncio
import json
import os
import re
import time
import uuid
from datetime import datetime, timedelta
from typing import Optional

import httpx
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

API_KEY = os.getenv("SCRAPER_API_KEY", "dev-key-change-me")
FRONTEND_URL = os.getenv("FRONTEND_URL", "*")

app = FastAPI(title="TechJobs Hub Scraper", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── In-memory store ───────────────────────────────────────────────────────────
jobs_db: list[dict] = []
scraper_state = {
    "is_running": False,
    "last_run": None,
    "sources": {
        "LinkedIn (DE)": {"count": 0, "last_scraped": None},
        "LinkedIn (TR)": {"count": 0, "last_scraped": None},
        "LinkedIn (UK)": {"count": 0, "last_scraped": None},
        "Indeed (DE)": {"count": 0, "last_scraped": None},
        "Indeed (UK)": {"count": 0, "last_scraped": None},
        "Kariyer.net (TR)": {"count": 0, "last_scraped": None},
        "SAP Careers": {"count": 0, "last_scraped": None},
        "Trendyol Careers": {"count": 0, "last_scraped": None},
        "Revolut Careers": {"count": 0, "last_scraped": None},
    },
}


# ─── Auth ──────────────────────────────────────────────────────────────────────
def require_api_key(x_api_key: str = Header(default="")):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")


# ─── Models ────────────────────────────────────────────────────────────────────
class Job(BaseModel):
    id: str
    title: str
    company: str
    country: str  # DE | TR | UK
    city: str
    type: str
    level: str
    skills: list[str]
    salary: Optional[str] = None
    description: str
    url: str
    posted_at: str
    source: str
    match_score: Optional[int] = None
    is_new: Optional[bool] = False
    is_featured: Optional[bool] = False
    remote: Optional[bool] = False
    visa_sponsorship: Optional[bool] = False


# ─── Skill detection ───────────────────────────────────────────────────────────
SKILL_KEYWORDS = [
    "Python", "JavaScript", "TypeScript", "Java", "React", "Vue.js", "Angular",
    "Node.js", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis",
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Terraform",
    "Git", "CI/CD", "Jenkins", "GitHub Actions",
    "REST API", "GraphQL", "FastAPI", "Spring Boot", "Django", "Flask",
    "Linux", "Bash", "PowerShell",
    "PyTorch", "TensorFlow", "scikit-learn", "Pandas", "NumPy",
    "Swift", "Kotlin", "React Native", "Flutter",
    "C#", "C++", "Go", "Rust", "PHP", "Ruby",
    "Figma", "Tailwind CSS", "SASS",
    "Elasticsearch", "Kafka", "RabbitMQ",
]

def extract_skills(text: str) -> list[str]:
    found = []
    lower = text.lower()
    for skill in SKILL_KEYWORDS:
        if skill.lower() in lower:
            found.append(skill)
    return list(set(found))[:8]


def detect_level(title: str, desc: str) -> str:
    text = (title + " " + desc).lower()
    if any(w in text for w in ["senior", "sr.", "lead", "principal", "staff"]):
        return "Senior"
    if any(w in text for w in ["mid", "intermediate", "experienced"]):
        return "Mid"
    return "Junior"


def detect_type(title: str, desc: str) -> str:
    text = (title + " " + desc).lower()
    if any(w in text for w in ["intern", "staj", "praktikum", "werkstudent"]):
        return "Staj"
    if any(w in text for w in ["part-time", "part time", "yarı zamanlı", "teilzeit"]):
        return "Part-time"
    if any(w in text for w in ["remote", "uzaktan", "home office", "homeoffice"]):
        return "Uzaktan"
    return "Tam Zamanlı"


def detect_remote(text: str) -> bool:
    return any(w in text.lower() for w in ["remote", "uzaktan", "home office", "homeoffice", "hybrid", "hibrit"])


def detect_visa(text: str) -> bool:
    return any(w in text.lower() for w in ["visa", "sponsorship", "relocation", "work permit"])


def compute_match(skills: list[str], title: str) -> int:
    base = 60
    base += min(len(skills) * 4, 25)
    it_keywords = ["developer", "engineer", "analyst", "data", "cloud", "devops", "intern", "software"]
    if any(k in title.lower() for k in it_keywords):
        base += 10
    return min(base + (hash(title) % 10), 98)


def is_new(posted_str: str) -> bool:
    try:
        d = datetime.fromisoformat(posted_str)
        return (datetime.now() - d).days <= 3
    except:
        return False


# ─── Scrapers ──────────────────────────────────────────────────────────────────

async def scrape_linkedin(country: str, keyword: str = "software developer intern") -> list[dict]:
    """Scrape LinkedIn job listings via public search."""
    country_codes = {"DE": "de", "TR": "tr", "UK": "gb"}
    geo_ids = {"DE": "101282230", "TR": "102105699", "UK": "101165590"}

    code = country_codes.get(country, "de")
    geo = geo_ids.get(country, "101282230")
    results = []

    queries = [
        f"software developer intern {country}",
        f"IT student junior developer",
        f"backend frontend developer junior",
    ]

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
    }

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=20) as client:
        for q in queries[:1]:  # Limit to 1 query to avoid rate limiting
            try:
                url = (
                    f"https://www.linkedin.com/jobs/search?"
                    f"keywords={q.replace(' ', '%20')}&"
                    f"geoId={geo}&"
                    f"f_WT=1,2,3&"
                    f"f_E=1,2&"  # Entry level, Associate
                    f"sortBy=DD"  # Most recent
                )
                resp = await client.get(url)
                if resp.status_code != 200:
                    continue

                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select("div.base-card, li.result-card")[:10]

                for card in cards:
                    try:
                        title_el = card.select_one("h3.base-search-card__title, h3.result-card__title")
                        company_el = card.select_one("h4.base-search-card__subtitle, h4.result-card__subtitle")
                        location_el = card.select_one("span.job-search-card__location, span.result-card__location")
                        link_el = card.select_one("a.base-card__full-link, a.result-card__full-card-link")
                        date_el = card.select_one("time")

                        if not (title_el and company_el and link_el):
                            continue

                        title = title_el.get_text(strip=True)
                        company = company_el.get_text(strip=True)
                        city = location_el.get_text(strip=True) if location_el else ""
                        job_url = link_el.get("href", "")
                        posted = date_el.get("datetime", datetime.now().strftime("%Y-%m-%d")) if date_el else datetime.now().strftime("%Y-%m-%d")

                        # Filter for IT/dev jobs
                        it_terms = ["developer", "engineer", "analyst", "data", "cloud", "devops", "software", "frontend", "backend", "fullstack", "intern", "stajyer", "entwickler"]
                        if not any(t in title.lower() for t in it_terms):
                            continue

                        skills = extract_skills(title)
                        job_type = detect_type(title, "")
                        level = detect_level(title, "")

                        job = {
                            "id": str(uuid.uuid4()),
                            "title": title,
                            "company": company,
                            "country": country,
                            "city": city.split(",")[0].strip() if city else "",
                            "type": job_type,
                            "level": level,
                            "skills": skills,
                            "salary": None,
                            "description": f"{company} şirketinde {title} pozisyonu.",
                            "url": job_url,
                            "posted_at": posted[:10] if len(posted) >= 10 else posted,
                            "source": f"LinkedIn ({country})",
                            "match_score": compute_match(skills, title),
                            "is_new": is_new(posted[:10] if len(posted) >= 10 else datetime.now().strftime("%Y-%m-%d")),
                            "is_featured": False,
                            "remote": detect_remote(title + city),
                            "visa_sponsorship": country == "UK",
                        }
                        results.append(job)
                    except Exception:
                        continue

                await asyncio.sleep(2)
            except Exception as e:
                print(f"LinkedIn {country} error: {e}")

    return results


async def scrape_indeed_de() -> list[dict]:
    """Scrape Indeed Germany."""
    results = []
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        "Accept-Language": "de-DE,de;q=0.9",
    }

    queries = [
        ("Junior+Developer+Praktikum", "Deutschland"),
        ("Werkstudent+Softwareentwicklung", "Berlin"),
        ("Junior+Backend+Developer", "München"),
    ]

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=20) as client:
        for q, loc in queries[:2]:
            try:
                url = f"https://de.indeed.com/jobs?q={q}&l={loc}&sort=date&fromage=14"
                resp = await client.get(url)
                if resp.status_code != 200:
                    continue

                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select("div.job_seen_beacon, div.tapItem")[:8]

                for card in cards:
                    try:
                        title_el = card.select_one("h2.jobTitle span, span[title]")
                        company_el = card.select_one("span.companyName, [data-testid='company-name']")
                        location_el = card.select_one("div.companyLocation, [data-testid='text-location']")
                        link_el = card.select_one("a[href*='/rc/clk'], a[id^='job_']")
                        desc_el = card.select_one("div.summary, div[class*='underShelfFooter']")

                        if not (title_el and company_el):
                            continue

                        title = title_el.get_text(strip=True)
                        company = company_el.get_text(strip=True)
                        city = location_el.get_text(strip=True) if location_el else "Deutschland"
                        desc = desc_el.get_text(strip=True) if desc_el else ""
                        job_url = "https://de.indeed.com" + link_el.get("href", "") if link_el else ""

                        skills = extract_skills(title + " " + desc)
                        posted = datetime.now().strftime("%Y-%m-%d")

                        job = {
                            "id": str(uuid.uuid4()),
                            "title": title,
                            "company": company,
                            "country": "DE",
                            "city": city.split(",")[0].strip(),
                            "type": detect_type(title, desc),
                            "level": detect_level(title, desc),
                            "skills": skills,
                            "salary": None,
                            "description": desc[:200] + "..." if len(desc) > 200 else desc or f"{company}'da {title}.",
                            "url": job_url,
                            "posted_at": posted,
                            "source": "Indeed (DE)",
                            "match_score": compute_match(skills, title),
                            "is_new": True,
                            "is_featured": False,
                            "remote": detect_remote(title + desc),
                            "visa_sponsorship": False,
                        }
                        results.append(job)
                    except Exception:
                        continue

                await asyncio.sleep(1.5)
            except Exception as e:
                print(f"Indeed DE error: {e}")

    return results


async def scrape_kariyer_net() -> list[dict]:
    """Scrape Kariyer.net for Turkish IT jobs."""
    results = []
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36",
        "Accept-Language": "tr-TR,tr;q=0.9",
    }

    urls = [
        "https://www.kariyer.net/is-ilanlari/yazilim-gelistirici?experience=0,1",
        "https://www.kariyer.net/is-ilanlari/junior-developer?experience=0,1",
    ]

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=20) as client:
        for url in urls[:1]:
            try:
                resp = await client.get(url)
                if resp.status_code != 200:
                    continue

                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select("div.list-items-wrapper .item, div.job-list-item")[:10]

                for card in cards:
                    try:
                        title_el = card.select_one("h2, h3, .job-title, [class*='title']")
                        company_el = card.select_one(".company-name, [class*='company']")
                        location_el = card.select_one(".location, [class*='location']")
                        link_el = card.select_one("a[href*='/is-ilani']")

                        if not title_el:
                            continue

                        title = title_el.get_text(strip=True)
                        company = company_el.get_text(strip=True) if company_el else "Şirket"
                        city = location_el.get_text(strip=True) if location_el else "İstanbul"
                        job_url = "https://www.kariyer.net" + link_el.get("href", "") if link_el else url

                        skills = extract_skills(title)
                        posted = datetime.now().strftime("%Y-%m-%d")

                        job = {
                            "id": str(uuid.uuid4()),
                            "title": title,
                            "company": company,
                            "country": "TR",
                            "city": city.split(",")[0].strip(),
                            "type": detect_type(title, ""),
                            "level": detect_level(title, ""),
                            "skills": skills if skills else ["Yazılım"],
                            "salary": None,
                            "description": f"{company} bünyesinde {title} pozisyonu için başvurular alınmaktadır.",
                            "url": job_url,
                            "posted_at": posted,
                            "source": "Kariyer.net (TR)",
                            "match_score": compute_match(skills, title),
                            "is_new": True,
                            "is_featured": False,
                            "remote": detect_remote(title),
                            "visa_sponsorship": False,
                        }
                        results.append(job)
                    except Exception:
                        continue

                await asyncio.sleep(1)
            except Exception as e:
                print(f"Kariyer.net error: {e}")

    return results


async def scrape_career_pages() -> list[dict]:
    """Scrape specific company career pages."""
    results = []

    targets = [
        {
            "company": "SAP SE",
            "country": "DE",
            "city": "Berlin",
            "url": "https://jobs.sap.com/search/?createNewAlert=false&q=junior+developer&locationsearch=Germany",
            "card_selector": "article.article-card, li.article--result",
            "title_sel": "h3, h2",
            "source": "SAP Careers",
        },
        {
            "company": "Trendyol",
            "country": "TR",
            "city": "İstanbul",
            "url": "https://careers.trendyol.com/jobs?department=Engineering",
            "card_selector": "div.job-item, li.job-listing",
            "title_sel": "h3, h2, .job-title",
            "source": "Trendyol Careers",
        },
    ]

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36",
    }

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=25) as client:
        for target in targets:
            try:
                resp = await client.get(target["url"])
                if resp.status_code != 200:
                    continue

                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select(target["card_selector"])[:6]

                for card in cards:
                    try:
                        title_el = card.select_one(target["title_sel"])
                        if not title_el:
                            continue

                        title = title_el.get_text(strip=True)
                        if not title or len(title) < 3:
                            continue

                        link_el = card.select_one("a")
                        job_url = link_el.get("href", target["url"]) if link_el else target["url"]
                        if job_url.startswith("/"):
                            from urllib.parse import urlparse
                            parsed = urlparse(target["url"])
                            job_url = f"{parsed.scheme}://{parsed.netloc}{job_url}"

                        skills = extract_skills(title)
                        posted = datetime.now().strftime("%Y-%m-%d")

                        job = {
                            "id": str(uuid.uuid4()),
                            "title": title,
                            "company": target["company"],
                            "country": target["country"],
                            "city": target["city"],
                            "type": detect_type(title, ""),
                            "level": detect_level(title, ""),
                            "skills": skills,
                            "salary": None,
                            "description": f"{target['company']} bünyesinde {title} pozisyonu açık.",
                            "url": job_url,
                            "posted_at": posted,
                            "source": target["source"],
                            "match_score": compute_match(skills, title),
                            "is_new": True,
                            "is_featured": True,
                            "remote": detect_remote(title),
                            "visa_sponsorship": target["country"] in ["DE", "UK"],
                        }
                        results.append(job)
                    except Exception:
                        continue

                await asyncio.sleep(1)
            except Exception as e:
                print(f"Career page {target['company']} error: {e}")

    return results


# ─── Main scrape orchestrator ──────────────────────────────────────────────────

async def run_all_scrapers():
    if scraper_state["is_running"]:
        print("Scraper already running, skipping.")
        return

    scraper_state["is_running"] = True
    print(f"[{datetime.now()}] Starting scrape...")

    all_jobs = []
    seen_urls: set[str] = set()

    tasks = [
        ("LinkedIn (DE)", scrape_linkedin("DE")),
        ("LinkedIn (TR)", scrape_linkedin("TR")),
        ("LinkedIn (UK)", scrape_linkedin("UK")),
        ("Indeed (DE)", scrape_indeed_de()),
        ("Kariyer.net (TR)", scrape_kariyer_net()),
        ("Career pages", scrape_career_pages()),
    ]

    for source_name, coro in tasks:
        try:
            jobs = await coro
            new_count = 0
            for job in jobs:
                if job["url"] not in seen_urls and job["url"]:
                    seen_urls.add(job["url"])
                    all_jobs.append(job)
                    new_count += 1
            scraper_state["sources"][source_name]["count"] = new_count
            scraper_state["sources"][source_name]["last_scraped"] = datetime.now().isoformat()
            print(f"  ✓ {source_name}: {new_count} jobs")
        except Exception as e:
            print(f"  ✗ {source_name}: {e}")

    if all_jobs:
        # Merge with existing, keep unique by URL
        existing_urls = {j["url"] for j in jobs_db}
        new_jobs = [j for j in all_jobs if j["url"] not in existing_urls]
        jobs_db.extend(new_jobs)

        # Keep only last 500 jobs
        if len(jobs_db) > 500:
            jobs_db[:] = sorted(jobs_db, key=lambda j: j.get("posted_at", ""), reverse=True)[:500]

    scraper_state["last_run"] = datetime.now().isoformat()
    scraper_state["is_running"] = False
    print(f"[{datetime.now()}] Scrape done. Total: {len(jobs_db)} jobs.")


# ─── Scheduler (every 6 hours) ────────────────────────────────────────────────
scheduler = AsyncIOScheduler()

@app.on_event("startup")
async def startup():
    scheduler.add_job(run_all_scrapers, "interval", hours=6, id="scrape_job")
    scheduler.start()
    # Run once on startup
    asyncio.create_task(run_all_scrapers())


@app.on_event("shutdown")
async def shutdown():
    scheduler.shutdown()


# ─── API Endpoints ─────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "jobs": len(jobs_db)}


@app.get("/status")
def status():
    return {
        "is_running": scraper_state["is_running"],
        "last_run": scraper_state["last_run"],
        "total_jobs": len(jobs_db),
        "mode": "live",
        "sources": [
            {"name": name, "count": v["count"], "last_scraped": v["last_scraped"]}
            for name, v in scraper_state["sources"].items()
        ],
    }


@app.post("/scrape")
async def trigger_scrape(x_api_key: str = Header(default="")):
    require_api_key(x_api_key)
    if scraper_state["is_running"]:
        return {"started": False, "message": "Already running"}
    asyncio.create_task(run_all_scrapers())
    return {"started": True}


@app.get("/jobs")
def get_jobs(
    q: Optional[str] = Query(None),
    country: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    level: Optional[str] = Query(None),
    techs: Optional[str] = Query(None),
    remote: Optional[bool] = Query(None),
    new_only: Optional[bool] = Query(None),
    limit: int = Query(50, le=100),
    offset: int = Query(0),
):
    filtered = list(jobs_db)

    if q:
        ql = q.lower()
        filtered = [j for j in filtered if ql in j["title"].lower() or ql in j["company"].lower() or any(ql in s.lower() for s in j.get("skills", []))]

    if country and country != "all":
        filtered = [j for j in filtered if j["country"] == country]

    if type and type != "all":
        filtered = [j for j in filtered if j["type"] == type]

    if level and level != "all":
        filtered = [j for j in filtered if j["level"] == level]

    if techs:
        tech_list = [t.strip() for t in techs.split(",")]
        filtered = [j for j in filtered if any(t in j.get("skills", []) for t in tech_list)]

    if remote:
        filtered = [j for j in filtered if j.get("remote") or j.get("type") == "Uzaktan"]

    if new_only:
        filtered = [j for j in filtered if j.get("is_new")]

    # Sort by match_score
    filtered.sort(key=lambda j: j.get("match_score", 0), reverse=True)

    total = len(filtered)
    paginated = filtered[offset:offset + limit]

    return {"jobs": paginated, "total": total, "source": "live"}
