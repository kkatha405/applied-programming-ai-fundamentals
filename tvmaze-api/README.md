# TVmaze API – Series Finder

A small web app with its own REST API. It connects to the public [TVmaze API](https://www.tvmaze.com/api), looks up a TV series by name and shows its details and full episode list.

![Series Finder: search and series info card](docs/screenshot.png)

![Series Finder: episode list for season 1](docs/screenshot-episodes.png)

## Purpose

- **Own API (FastAPI):** two endpoints wrap TVmaze and return clean, simplified JSON.
  - `GET /tv/{name}`: series details (ID, years, status, genres, rating, network, poster, summary without HTML tags).
  - `GET /tv/{name}/episodes?season=2&q=pilot`: all episodes, optionally filtered by season and/or title.
- **Web interface ("Series Finder"):** a single page served at `/` that uses the API. You search for a series, see a poster and info card, switch between seasons and search episodes by title or by code (e.g. `s3e5`).

## Data collection

All data comes live from the public TVmaze REST API (`https://api.tvmaze.com`), which needs no API key. `tvmaze.py` calls it with `requests` in two steps:

1. Name → show: `GET /singlesearch/shows?q={name}` returns the best match, including its ID.
2. ID → episodes: `GET /shows/{id}/episodes` returns every episode.

`main.py` then picks the fields the interface needs, removes HTML tags from summaries and applies the filters.

## Data persistence

Not applicable. Every request fetches fresh data from TVmaze, and nothing is stored in a file or database. This was a deliberate decision: TVmaze is fast and always up to date, and the app has no user data to keep. A cache would be the next step if the app had many users (see limitations).

## User interaction

1. Start the server (see Setup) and open <http://127.0.0.1:8000>.
2. Type a series name (e.g. *The Big Bang Theory*) and click **Search**.
3. Read the info card, click a **Season** button to filter, or type in the episode search (a title word, or a code like `s3e5`).
4. Developers can call the API directly, e.g. <http://127.0.0.1:8000/tv/friends/episodes?season=1>. FastAPI also generates interactive docs at <http://127.0.0.1:8000/docs>.

## Setup

**Requirements:** Python 3.10 or newer (the code uses `int | None` type hints) and an internet connection.

```bash
cd tvmaze-api
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

Then open <http://127.0.0.1:8000>. No configuration or API key is needed, and there is no `.env` file.

To test only the TVmaze client from the command line: `python tvmaze.py` (prints the ID and episode count for *The Big Bang Theory*).

| File | Role |
|------|------|
| `tvmaze.py` | Client for the TVmaze API (name → show, ID → episodes) |
| `main.py` | FastAPI app: own endpoints, cleaning and filtering, serves the page |
| `index.html` | Series Finder interface (HTML, CSS and JavaScript in one file) |
| `requirements.txt` | Python packages: `fastapi`, `uvicorn`, `requests` |

## Learning

> *Draft. Katharina, please check and rewrite this in your own words.*

- **Building my own API on top of someone else's:** with FastAPI, a Python function becomes an endpoint with a decorator. Path and query parameters (`season`, `q`) are validated automatically, and `/docs` comes for free.
- **Challenge: TVmaze has no "episodes by name" endpoint.** Episodes can only be requested by show ID. I split the work into two steps (name → ID → episodes) and kept them in a separate module, `tvmaze.py`, which I could test on its own before building the web app.
- **Challenge: messy data.** Summaries contain HTML tags (`<p>`, `<b>`), and some fields are missing for some shows (no network, no image, no rating). I strip the tags with a regular expression, and I use `.get()` with defaults so that missing fields do not crash the API. In the interface, every value from the API is escaped before it is shown.
- **Git and environments:** `pip freeze > requirements.txt` in PowerShell saved the file as UTF-16, which other tools could not read. The audit found this, and I replaced it with a UTF-8 file listing only the direct dependencies.

## Limitations and assistance

- **Limitations:** if TVmaze is unreachable or rate-limits requests, the API answers with a generic error (HTTP 500) instead of a clear message. `singlesearch` returns only the single best match, so similarly named series cannot be chosen. There is no caching and there are no automated tests.
- **External sources:** data from [TVmaze](https://www.tvmaze.com/api) (CC BY-SA; credited in the page footer), plus the [FastAPI](https://fastapi.tiangolo.com) and [Requests](https://requests.readthedocs.io) documentation.
- **AI assistance:** Claude (Anthropic) was used as a coding assistant, especially for the design of the web interface. A copy of its generated files was at first committed by mistake in a `Claude outputs/` folder; it was removed after the audit. Claude was also used to restructure the repository, write this README and run the publication audit (see [AUDIT.md](AUDIT.md)).
