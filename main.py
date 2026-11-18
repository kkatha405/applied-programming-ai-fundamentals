import html
import re
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse

from tvmaze import find_show, get_episodes

app = FastAPI(title="TV Series API")
INDEX_FILE = Path(__file__).parent / "index.html"


def clean_text(text):
    """Remove HTML tags like <p> and <b> from TVMaze summaries."""
    if not text:
        return None
    return html.unescape(re.sub(r"<[^>]+>", "", text)).strip()


@app.get("/", response_class=HTMLResponse)
def home():
    """The website (interface) that uses our own API."""
    return INDEX_FILE.read_text(encoding="utf-8")


@app.get("/tv/{name}")
def show_info(name: str):
    """Name -> show details (incl. ID)."""
    show = find_show(name)
    if show is None:
        raise HTTPException(status_code=404, detail="Show not found")
    network = show.get("network") or show.get("webChannel") or {}
    return {
        "id": show["id"],
        "name": show["name"],
        "premiered": show.get("premiered"),
        "ended": show.get("ended"),
        "status": show.get("status"),
        "genres": show.get("genres") or [],
        "rating": (show.get("rating") or {}).get("average"),
        "network": network.get("name"),
        "image": (show.get("image") or {}).get("medium"),
        "summary": clean_text(show.get("summary")),
    }


@app.get("/tv/{name}/episodes")
def show_episodes(name: str, season: int | None = None, q: str | None = None):
    """Name -> ID -> episodes. Optional filters: ?season=2 and/or ?q=pilot"""
    show = find_show(name)
    if show is None:
        raise HTTPException(status_code=404, detail="Show not found")
    episodes = get_episodes(show["id"])
    if season is not None:
        episodes = [e for e in episodes if e["season"] == season]
    if q:
        episodes = [e for e in episodes if q.lower() in (e["name"] or "").lower()]
    return {
        "show": show["name"],
        "total": len(episodes),
        "episodes": [
            {
                "season": e["season"],
                "number": e.get("number"),
                "title": e["name"],
                "airdate": e.get("airdate"),
                "runtime": e.get("runtime"),
                "rating": (e.get("rating") or {}).get("average"),
                "image": (e.get("image") or {}).get("medium"),
            }
            for e in episodes
        ],
    }
