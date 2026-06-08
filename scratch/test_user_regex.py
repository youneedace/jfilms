import re

with open("scratch/homepage_test.html", "r", encoding="utf-8") as f:
    html = f.read()

cards = re.findall(
    r'<a[^>]+href=["\'](https?://sportsurge\.ws/(?:watch|event)/[^"\']+)["\'][^>]*>(.*?)</a>',
    html,
    re.DOTALL,
)

print("Found cards:", len(cards))
for link, content in cards:
    texts = re.findall(r'>([^<\s][^<<]{2,60})<<', content)
    print("Link:", link)
    print("Matched texts:", texts)
