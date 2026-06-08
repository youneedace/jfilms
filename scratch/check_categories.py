import requests

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}
SPORTSURGE_HEADERS = {
    **HEADERS,
    "Referer": "https://sportsurge.ws/",
}

for sport, suffix in [
    ("nba", "livestreams3"),
    ("mlb", "livestreams2"),
    ("nhl", "livestreams3"),
    ("nfl", "livestreams3")
]:
    url = f"https://sportsurge.ws/{sport}/{suffix}"
    try:
        r = requests.get(url, headers=SPORTSURGE_HEADERS, timeout=5)
        print(f"URL: {url} -> Status: {r.status_code}")
        if r.status_code == 200:
            print("  Length:", len(r.text))
            # search for watch or event URLs
            import re
            cards = re.findall(
                r'<a[^>]+href=["\'](https?://sportsurge\.ws/(?:watch|event)/[^"\']+)["\'][^>]*>(.*?)</a>',
                r.text,
                re.DOTALL
            )
            print(f"  Found {len(cards)} match cards.")
            for c in cards[:3]:
                print(f"    - {c[0]}")
    except Exception as e:
        print(f"Error {url}: {e}")
