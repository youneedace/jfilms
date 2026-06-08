import requests
import re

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

try:
    r = requests.get("https://sportsurge.ws", headers=SPORTSURGE_HEADERS, timeout=10)
    print("Status:", r.status_code)
    
    # Save the HTML to check it
    with open("scratch/homepage_test.html", "w", encoding="utf-8") as f:
        f.write(r.text)
        
    print("Saved HTML. Parsing matches:")
    cards = re.findall(
        r'<a[^>]+href=["\'](https?://sportsurge\.ws/(?:watch|event)/[^"\']+)["\'][^>]*>(.*?)</a>',
        r.text,
        re.DOTALL,
    )
    print(f"Found {len(cards)} match cards.")
    for i, (link, content) in enumerate(cards[:20]):
        print(f"\nCard {i+1}:")
        print(f"  Link: {link}")
        # Strip internal tags or print raw
        print(f"  Content: {content.strip()[:100]}...")
except Exception as e:
    print("Error:", e)
