import re

with open("scratch/homepage_test.html", "r", encoding="utf-8") as f:
    html = f.read()

cards = re.findall(
    r'<a[^>]+href=["\'](https?://sportsurge\.ws/(?:watch|event)/[^"\']+)["\'][^>]*>(.*?)</a>',
    html,
    re.DOTALL,
)

print("Testing corrected regex:")
for link, content in cards:
    # Test r'>([^<\s][^<]{2,60})<'
    texts = re.findall(r'>([^<\s][^<]{2,60})<', content)
    texts_clean = [t.strip() for t in texts if t.strip().lower() not in ("watch", "live", "vs")]
    print(f"\nLink: {link}")
    print(f"  Raw matches: {texts}")
    print(f"  Cleaned: {texts_clean}")
