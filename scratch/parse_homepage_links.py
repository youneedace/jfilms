from bs4 import BeautifulSoup

with open("scratch/homepage_test.html", "r", encoding="utf-8") as f:
    soup = BeautifulSoup(f.read(), "html.parser")

print("Checking header/navigation links:")
for a in soup.find_all("a", href=True):
    href = a["href"]
    text = a.get_text(strip=True)
    if "sportsurge.ws" in href or href.startswith("/") or len(href) < 30:
        print(f"  Link text: '{text}' -> Href: '{href}'")
