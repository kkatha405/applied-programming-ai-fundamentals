# Publication audit – TVmaze API

The course audit prompt was run with my coding assistant (Claude) from the project root, first on the original repository and again after the fixes. Secret values are never printed, and this file contains no secrets or personal data.

## What was checked

- Every tracked file and the Git status of the project
- The full Git history (all commits): secret patterns (API keys, tokens, private keys, passwords), sensitive file names and personal data in commit metadata
- `.gitignore` rules, by checking that typical local files would be ignored
- Dependencies (`requirements.txt`), setup instructions and configuration
- README coverage of purpose, data collection, persistence, user interaction, setup, learning and limitations

## Round 1 – findings (before fixes)

| # | Type | Finding | Action needed? |
|---|------|---------|----------------|
| T1 | Confirmed | `Claude outputs/` (generated duplicates of `index.html` and `main.py`) was tracked | Yes: clutter that confuses readers about which file is real |
| T2 | Confirmed | No README | Yes, required |
| T3 | Confirmed | `requirements.txt` in UTF-16 (PowerShell `pip freeze`) with indirect packages pinned | Yes, because other tools and operating systems may fail to read it |
| T4 | Confirmed | A personal email address appeared in the commit metadata of all 5 commits | Yes, personal data must not be published |
| T5 | Improvement | `.gitignore` missing editor/OS files | Yes, small change |
| T6 | Improvement | Python 3.10+ needed (`int \| None`) but not stated | Yes, documented |
| T7 | Possible concern | API data is rendered with `innerHTML` | No: every value already passes through an escaping function; documented as a deliberate decision |

No API keys or secrets were found. TVmaze needs no key, and `.venv/`, `__pycache__/` and `.env` were never committed.

## Fixes made

| Finding | Fix | Commit message |
|---------|-----|----------------|
| T1 | Removed `Claude outputs/` and added it to `.gitignore` | *TVmaze API: remove duplicated generated files …* |
| T2, T6, T7 | English README with all sections, a screenshot and the Python version | *Add English READMEs for all projects …* |
| T3 | `requirements.txt` rewritten as UTF-8 with only `fastapi`, `uvicorn`, `requests` | *TVmaze API: rewrite requirements.txt …* |
| T4 | Author email rewritten to the GitHub `noreply` address in the published repository (`git filter-repo --mailmap`) | (history rewrite, no separate commit) |
| T5 | `.gitignore` extended | *TVmaze API: extend .gitignore (audit T5)* |

## Round 2 – re-check after fixes

- Secrets in the working tree and full history: **none found**
- Personal email in commit metadata: **0 commits** (was 5) ✔
- `requirements.txt`: UTF-8 ✔; a fresh virtual environment installed it without errors, and the server started and served the page (`GET /` → 200) ✔
- `.gitignore` check: `.env`, `.venv/`, `__pycache__/`, `.DS_Store` and `Claude outputs/` are ignored ✔
- README: all seven required sections present ✔; screenshot in `docs/screenshot.png` ✔

## Remaining limitations

- The two `Claude outputs/` files still exist in older commits. They were not removed from history because they only duplicate the project's own code and contain nothing sensitive.
- The live calls to TVmaze could not be tested in the audit environment (no internet access to TVmaze), only on my laptop.
- If TVmaze is unreachable, the API returns a generic HTTP 500 error; this is noted in the README.
- Finding no issues does not prove the project is safe; it only means the checks above found nothing.
