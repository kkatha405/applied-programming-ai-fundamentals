# Publication audit – Books to Scrape

The course audit prompt was run with my coding assistant (Claude) from the project root, first on the original repository and again after the fixes. The Supabase database was checked with read-only queries and the Supabase security advisor. Secret values are never printed, and this file contains no secrets or personal data.

## What was checked

- Every tracked file and the Git status of the project
- The full Git history (all commits): secret patterns (API keys, JWTs, Supabase keys, private keys, passwords), sensitive file names (`.env`, credentials) and personal data in commit metadata
- `.gitignore` rules, by checking that typical local files would be ignored
- Dependencies (`requirements.txt`), setup instructions and the configuration example (`.env.example`)
- README coverage of purpose, data collection, persistence, user interaction, setup, learning and limitations
- The Supabase project: table access rules (Row Level Security) and the built-in security advisor

## Round 1 – findings (before fixes)

| # | Type | Finding | Action needed? |
|---|------|---------|----------------|
| B1 | Confirmed | Row Level Security was **disabled** on all three tables (`books`, `price_history`, `connection_test`); Supabase advisor level ERROR. Anyone with the project URL and the public key could change or delete every row. | Yes, this was the most important finding |
| B2 | Confirmed | README out of date ("The scraper script hasn't been written yet") and missing most required sections | Yes, required |
| B3 | Confirmed | A personal email address appeared in the commit metadata of all 7 commits | Yes, personal data must not be published |
| B4 | Improvement | `pandas` is imported by `app.py` but not listed in `requirements.txt` | Yes, for reproducibility |
| B5 | Improvement | `schema.sql` did not contain any security rules, so a new project would repeat B1 | Yes |
| B6 | Improvement | `.env.example` did not explain which Supabase key to use | Yes |
| B7 | Possible concern | Function defaults in `load_books.py` differ from the constants actually used | No code change; explained in the README |
| B8 | Possible concern | `connection_test` table only exists for the first connection test | Kept, but protected by RLS |

No secrets were found in the files or the history: `.env` is git-ignored and was never committed, and `.env.example` only contains placeholders. The database holds public demo-shop data (1,000 books, 1,159 price records), not personal data.

## Fixes made

| Finding | Fix | Where |
|---------|-----|-------|
| B1, B5, B8 | RLS enabled on all three tables. Read-only (`select`) policies were added for `books` and `price_history`; writing now needs the secret key, which only lives in the local `.env`. The same SQL is in `schema.sql`. | Supabase database (migration `enable_rls_read_only_policies`) and commit *Books to Scrape: enable Row Level Security in schema.sql …* |
| B2, B7 | English README with all sections, a screenshot and a setup guide | Commit *Add English READMEs for all projects …* |
| B3 | Author email rewritten to the GitHub `noreply` address in the published repository (`git filter-repo --mailmap`) | History rewrite |
| B4 | `pandas` added to `requirements.txt` | Same commit as B1 |
| B6 | `.env.example` explains when to use the secret key and when the public key is enough | Same commit as B1 |

## Round 2 – re-check after fixes

- Supabase security advisor: the ERROR `rls_disabled_in_public` is **gone** ✔. One INFO note remains: `connection_test` has RLS but no policy. This is intentional, since only the secret key should use that table.
- Access test with the public (anon) role, inside a transaction that was rolled back: it can **read** all 1,000 books ✔ and can **update 0 rows** ✔.
- End-to-end check: after RLS was enabled, I ran the search app on my laptop with the **public** key. It loaded the books, and the filters, table and chart worked (see the screenshots in the README) ✔
- Secrets in the working tree and the full history: **none**. The only pattern hit is the word `sb_secret_...` in the explanatory comment in `.env.example`; I checked it by hand, and it is a description, not a key.
- Personal email in commit metadata: **0 commits** (was 7) ✔
- `.gitignore` check: `.env`, `.venv/`, `__pycache__/` and `.DS_Store` are ignored ✔
- README: all seven required sections present ✔

## Remaining limitations

- The local `.env` from my previous laptop could not be inspected. The key in it was never committed, so it was not rotated. If a key ever leaves my machine, I will rotate it in Supabase.
- The audit does not execute code. The scraper scripts (`load_books.py`, `skimmer.py`) were not run again after RLS was enabled, because the data was already stored. Running them now requires the secret key in `.env`, as described in the README.
- `requirements.txt` does not pin versions, so a future library update could break the setup.
- Free Supabase projects pause after a period of inactivity. If the app cannot connect, the project has to be restored in the Supabase dashboard.
- Finding no issues does not prove the project is safe; it only means the checks above found nothing.
