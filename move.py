"""Changes the city in the window.

python3 move.py Meknes
python3 move.py Lisbon --photo lisbon.jpg --author "Name, Unsplash" --about "The river." --zone Europe/Lisbon --lat 38.72 --lon -9.14
"""
import argparse
from zoneinfo import ZoneInfo
import yaml
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("city")
parser.add_argument("--photo")
parser.add_argument("--author")
parser.add_argument("--about")
parser.add_argument("--zone")
parser.add_argument("--lat", type=float)
parser.add_argument("--lon", type=float)
new = parser.parse_args()

with open("cities.yml", encoding="utf-8") as file:
    cities = yaml.safe_load(file)

if new.photo:
    if None in (new.author, new.about, new.zone, new.lat, new.lon):
        parser.error("a new city needs --author, --about, --zone, --lat and --lon")
    ZoneInfo(new.zone)
    photo = Image.open(new.photo).convert("RGB")
    width, height = photo.size
    if width / height > 4 / 3:
        side = int(height * 4 / 3)
        left = (width - side) // 2
        photo = photo.crop((left, 0, left + side, height))
    else:
        side = int(width * 3 / 4)
        top = (height - side) // 2
        photo = photo.crop((0, top, width, top + side))
    photo.thumbnail((1600, 1200))
    path = "images/cities/" + new.city.lower().replace(" ", "-") + ".jpg"
    photo.save(path, quality=84)
    cities[new.city] = {"description": new.about, "image": path, "author": new.author, "timezone": new.zone, "latitude": new.lat, "longitude": new.lon}
    with open("cities.yml", "w", encoding="utf-8") as file:
        yaml.safe_dump(cities, file, allow_unicode=True, sort_keys=False)

if new.city not in cities:
    parser.error("no photo for " + new.city + " yet")

now = {"title": new.city, "path": "journal.html"}
now.update(cities[new.city])
with open("now.yml", "w", encoding="utf-8") as file:
    yaml.safe_dump([now], file, allow_unicode=True, sort_keys=False)

lines = []
for city, place in cities.items():
    lines.append("- " + city + ": " + place["author"])
with open("_photos.md", "w", encoding="utf-8") as file:
    file.write("\n".join(lines) + "\n")
print("The window shows", new.city)
