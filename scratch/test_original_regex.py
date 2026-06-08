import re

with open("scratch/homepage_test.html", "r", encoding="utf-8") as f:
    html = f.read()

cards = re.findall(
    r'<a[^>]+href=["\'](https?://sportsurge\.ws/(?:watch|event)/[^"\']+)["\'][^>]*>(.*?)</a>',
    html,
    re.DOTALL,
)

print("Testing simple tag-content regex:")
for link, content in cards:
    # Test r'>([^<]+)<'
    texts = re.findall(r'>([^<]+)<', content)
    texts_clean = [t.strip() for t in texts if len(t.strip()) >= 2 and t.strip().lower() not in ("watch", "live", "vs")]
    print(f"\nLink: {link}")
    print(f"  Raw matches: {texts[:5]}")
    print(f"  Cleaned: {texts_clean}")
