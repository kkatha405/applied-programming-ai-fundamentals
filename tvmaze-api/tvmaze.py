import requests

BASE_URL = "https://api.tvmaze.com"

def find_show(name):
    """Step 1: name -> show (incl. ID)"""
    r = requests.get(f"{BASE_URL}/singlesearch/shows", params={"q": name}, timeout=10)
    if r.status_code == 404:
        return None
    r.raise_for_status()
    return r.json()

def get_episodes(show_id):
    """Step 2: ID -> all episodes"""
    r = requests.get(f"{BASE_URL}/shows/{show_id}/episodes", timeout=10)
    r.raise_for_status()
    return r.json()

if __name__ == "__main__":
    show = find_show("big bang theory")
    print(show["id"], show["name"])
    episodes = get_episodes(show["id"])
    print(len(episodes), "episodes found")
    first = episodes[0]
    print(f"S{first['season']}E{first['number']}: {first['name']}")