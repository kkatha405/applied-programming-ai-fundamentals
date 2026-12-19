# Applied Programming and AI Fundamentals – Individual Submission

**Katharina Kopp** · MSc Finance, Nova SBE · December 2026

This repository contains my three course projects. Each one lives in its own folder and has its own README (purpose, data collection, persistence, user interaction, setup, learning, limitations) and an `AUDIT.md` with the publication audit.

| # | Project | What it is | Tech | Links |
|---|---------|-----------|------|-------|
| 1 | **Momentum Dash replica** | Chrome extension that turns the new tab into a dashboard: nature photos, clock, Google search, timer, to-do list with deadlines, notes and Spotify control | JavaScript, HTML/CSS, Chrome Manifest V3, Spotify Web API (OAuth PKCE) | [README](momentum/README.md) · [Audit](momentum/AUDIT.md) |
| 2 | **Books to Scrape** | Scrapes all 1,000 books from books.toscrape.com, stores them and their price history in Supabase, and presents them in a searchable web app | Python, Requests, Beautiful Soup, Supabase (PostgreSQL), Streamlit | [README](books-to-scrape/README.md) · [Audit](books-to-scrape/AUDIT.md) |
| 3 | **TVmaze API – Series Finder** | Own REST API on top of the TVmaze API, plus a web page to search series and their episodes | Python, FastAPI, Requests, HTML/JavaScript | [README](tvmaze-api/README.md) · [Audit](tvmaze-api/AUDIT.md) |

## Repository structure

```
.
├── README.md            ← you are here
├── momentum/            ← Project 1: Chrome extension (no installation needed)
├── books-to-scrape/     ← Project 2: scraper + Supabase + Streamlit
└── tvmaze-api/          ← Project 3: FastAPI + web page
```

## Quick start

| Project | Run it |
|---------|--------|
| Momentum | `chrome://extensions` → Developer mode → **Load unpacked** → choose `momentum/` → open a new tab |
| Books to Scrape | `cd books-to-scrape` → `pip install -r requirements.txt` → create `.env` from `.env.example` → `python load_books.py` → `streamlit run app.py` |
| TVmaze API | `cd tvmaze-api` → `pip install -r requirements.txt` → `uvicorn main:app --reload` → open <http://127.0.0.1:8000> |

Full instructions are in each project's README.

## Git history

Each project was first developed in its own repository. To hand in one link, the three repositories were merged into this one with `git subtree add`, which **keeps every original commit**. `git log -- momentum/` therefore still shows how Momentum was built step by step. The commits after the merge are the documentation, translation and audit fixes.

## Publication audit

Before publishing, I ran the course's audit prompt with my coding assistant from the root folder of each project, reviewed the findings, fixed the relevant issues and ran the audit again. The results, including what was not fixed and why, are in each project's `AUDIT.md`. No secrets are stored in this repository: credentials are only kept in git-ignored `.env` files, and `.env.example` shows placeholders.

## What I learned across the projects

- **Remote vs. local infrastructure.** Halfway through the course I had to switch laptops. Moving my projects taught me how they are really set up: what lives on GitHub (code and history), what only existed on my old laptop (local copies, the git-ignored `.env` with my keys, virtual environments) and what lives in the cloud (the Supabase database, which had paused itself). Recreating everything from GitHub alone was the best test of whether my READMEs and setup instructions actually work.
- **Publishing safely.** The audits showed that "no password in the code" is not enough. My personal email was in the commit history, and the database was writable with the public key. I now check the history, the `.gitignore` and the cloud settings before making anything public.

## AI assistance

I used Claude (Anthropic) as a coding assistant in all three projects, and to translate, restructure and document this submission and run the audits. Details are in each README under *Limitations and assistance*.
