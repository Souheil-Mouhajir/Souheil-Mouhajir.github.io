"""Runs after quarto render. Gives each entry of the RSS feeds its own link."""
import re
from html import escape, unescape
from pathlib import Path
import yaml

site = "https://souheil-mouhajir.github.io/"
links = {}
for name in ["timeline.yml", "published.yml", "papers.yml", "notes.yml"]:
    for item in yaml.safe_load(Path(name).read_text(encoding="utf-8")):
        if item.get("path"):
            links.setdefault(item["title"], item["path"])
books = set()
for name in ["library.yml", "french.yml", "arabic.yml"]:
    for item in yaml.safe_load(Path(name).read_text(encoding="utf-8")):
        books.add(item["title"])

def fix(match):
    entry = match.group(0)
    title = unescape(re.search(r"<title>(.*?)</title>", entry, re.S).group(1))
    if title in books:
        return ""
    if f"<link>{site}</link>" not in entry:
        return entry
    link = links.get(title, "journal.html")
    if not link.startswith("http"):
        link = site + link
    guid = link + "#" + re.sub(r"\W+", "-", title.lower()).strip("-")
    entry = entry.replace(f"<link>{site}</link>", f"<link>{escape(link)}</link>")
    return re.sub(r"<guid.*?</guid>", lambda m: f'<guid isPermaLink="false">{escape(guid)}</guid>', entry)

for name in ["docs/journal.xml", "docs/library.xml"]:
    feed = Path(name)
    if feed.exists():
        feed.write_text(re.sub(r"<item>.*?</item>\n?", fix, feed.read_text(encoding="utf-8"), flags=re.S), encoding="utf-8")
Path("docs/.nojekyll").touch()
