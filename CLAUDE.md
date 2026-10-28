# CLAUDE.md

Instructions for Claude when working in this repository.

## Project

University web scraping project: scrape book data from https://books.toscrape.com
and store it in a Supabase database. Written in Python.

## Rules

1. **Never run scripts or install packages yourself.** Only create and edit files.
   The user runs everything (e.g. `pip install`, `python ...`) on their own machine.
2. **Explain briefly what each file does** whenever you create or change one.
3. **Keep code simple and commented for a beginner.**
   - Prefer plain, readable code over clever one-liners.
   - Add short comments explaining what each step does and why.
   - Avoid advanced patterns (classes, decorators, async, etc.) unless truly needed.

## Notes

- Secrets (`SUPABASE_URL`, `SUPABASE_KEY`) live in `.env`, which is git-ignored.
  `.env.example` shows the expected variable names. Never put real keys in code.
- Dependencies are listed in `requirements.txt`.
