# Web Scraper Books

A university project that scrapes book data (title, price, rating, availability, etc.)
from [books.toscrape.com](https://books.toscrape.com) and stores it in a
[Supabase](https://supabase.com) database using Python.

## Setup

1. **Create and activate a virtual environment**

   ```bash
   python -m venv .venv
   # Windows
   .venv\Scripts\activate
   # macOS / Linux
   source .venv/bin/activate
   ```

2. **Install the dependencies**

   ```bash
   pip install -r requirements.txt
   ```

3. **Add your Supabase credentials**

   Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_KEY`
   (found in your Supabase project under *Project Settings → API*).

## Run

> The scraper script hasn't been written yet. Once it exists, run it with:

```bash
python scraper.py
```

## Project files

| File | Purpose |
|------|---------|
| `requirements.txt` | Python packages the project needs |
| `.env.example` | Template for the Supabase credentials |
| `.gitignore` | Keeps secrets, the virtual env and cache files out of git |
| `CLAUDE.md` | Rules for the AI assistant working on this repo |
