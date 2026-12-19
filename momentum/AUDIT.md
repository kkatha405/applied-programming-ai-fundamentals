# Publication audit – Momentum

The course audit prompt was run with my coding assistant (Claude) from the project root, first on the original repository and again after the fixes. Secret values are never printed, and this file contains no secrets or personal data.

## What was checked

- Every tracked file and the Git status of the project
- The full Git history (all commits): secret patterns (API keys, tokens, private keys, passwords), sensitive file names (`.env`, `.pem`, credentials) and personal data in commit metadata
- `.gitignore` rules, by checking that typical local files would be ignored
- Dependencies, setup instructions and configuration examples
- README coverage of purpose, data collection, persistence, user interaction, setup, learning and limitations

## Round 1 – findings (before fixes)

| # | Type | Finding | Action needed? |
|---|------|---------|----------------|
| M1 | Confirmed | No `.gitignore`: editor/OS files or a packed extension key (`.pem`) could be committed by accident | Yes, because a `.pem` key would let others publish updates as my extension |
| M2 | Confirmed | README in German, covering only features and installation; required sections and a screenshot missing | Yes, required by the guidelines |
| M3 | Improvement | Interface text and code comments in German | Yes, so the English-speaking reviewer can follow the code |
| M4 | Possible concern | Spotify tokens are stored in `localStorage` | No code change: acceptable for a personal, unpacked extension; documented as a limitation |
| M5 | Improvement | Background photos come from Unsplash without credit | Yes, credit added in the README |

No secrets were found. The Spotify sign-in uses PKCE, so the project has no client secret, and the Client ID is typed in at runtime. All commits use the GitHub `noreply` email.

## Fixes made

| Finding | Fix | Commit message |
|---------|-----|----------------|
| M1 | Added `.gitignore` (editor/OS files, `*.crx`, `*.pem`, `*.zip`, `.env`) | *Momentum: add .gitignore (audit M1)* |
| M2, M4, M5 | New English README with all sections, a screenshot, a file overview, the Unsplash credit and the limitations | *Add English READMEs for all projects …* |
| M3 | Translated all interface text, ARIA labels, error messages and comments; `lang="en"`, English date format | *Momentum: translate user interface and code comments to English* |

## Round 2 – re-check after fixes

- Secrets in the working tree and full history: **none found**
- Sensitive files ever committed: **none**
- `.gitignore` check: `.env`, `.DS_Store`, `key.pem`, `.venv/` and `__pycache__/` are now ignored ✔
- README: all seven required sections present ✔; screenshot in `docs/screenshot.png` ✔
- German text left in code: **none** ✔
- JavaScript syntax check (`node --check`) and `manifest.json` validation passed after the translation ✔

## Remaining limitations

- The audit does not execute code, so the extension was checked by hand in Microsoft Edge (Chromium) when taking the screenshot. The Spotify flow can only be tested with a Spotify Premium account.
- On my previous laptop, the local copy contained traces of a history rewrite (`refs/original`). The history published here was scanned in full and is clean.
- Finding no issues does not prove the project is safe; it only means the checks above found nothing.
