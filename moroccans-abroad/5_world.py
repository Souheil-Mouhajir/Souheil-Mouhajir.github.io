"""Builds data/world_routes.csv and data/world.json: every route between two countries, 1990 to 2024."""
import json
import geopandas as gpd
import pandas as pd
import shapely
from pyproj import Geod

years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]

# 1. United Nations: every pair of countries. Codes from 900 up are regions. A blank year becomes 0
sheet = pd.read_excel("raw/undesa.xlsx", sheet_name="Table 1", header=None, skiprows=11)
routes = sheet[(sheet[4] < 900) & (sheet[6] < 900) & (sheet[4] != sheet[6])]
routes = routes[[6, 4, 7, 8, 9, 10, 11, 12, 13, 14]].fillna(0).astype(int)
routes.columns = ["origin", "home"] + [f"people{y}" for y in years]
routes = routes[routes[[f"people{y}" for y in years]].sum(axis=1) > 0]
living = sheet[(sheet[4] < 900) & (sheet[6] == 900)].set_index(4)[[7, 8, 9, 10, 11, 12, 13, 14]].fillna(0).astype(int)
world = sheet[(sheet[4] == 900) & (sheet[6] == 900)][[7, 8, 9, 10, 11, 12, 13, 14]].iloc[0].astype(int).tolist()

# 2. short names
names = dict(zip(sheet[4], sheet[1])) | dict(zip(sheet[6], sheet[5]))
short = {
    "Bolivia (Plurinational State of)": "Bolivia", "Venezuela (Bolivarian Republic of)": "Venezuela", "Iran (Islamic Republic of)": "Iran",
    "Syrian Arab Republic": "Syria", "Republic of Korea": "South Korea", "Dem. People's Republic of Korea": "North Korea",
    "Russian Federation": "Russia", "Republic of Moldova": "Moldova", "United Republic of Tanzania": "Tanzania",
    "Lao People's Democratic Republic": "Laos", "Viet Nam": "Vietnam", "Brunei Darussalam": "Brunei",
    "China, Hong Kong SAR": "Hong Kong", "China, Macao SAR": "Macao", "China, Taiwan Province of China": "Taiwan",
    "State of Palestine": "Palestine", "Democratic Republic of the Congo": "DR Congo", "Micronesia (Fed. States of)": "Micronesia",
    "Micronesia (Federated States of)": "Micronesia", "Falkland Islands (Malvinas)": "Falkland Islands", "Sint Maarten (Dutch part)": "Sint Maarten",
    "Saint Martin (French part)": "Saint Martin", "United States of America": "United States", "Wallis and Futuna Islands": "Wallis and Futuna",
}
def clean(name):
    name = name.replace("*", "").strip()
    return short.get(name, name)

# 3. a point for each place: the capital, or the middle of the territory
borders = gpd.read_file("raw/borders.zip")
borders["code"] = pd.to_numeric(borders["ISO_N3_EH"], errors="coerce")
borders["geometry"] = borders.geometry.make_valid()
iso = borders[borders["code"] > 0].sort_values("POP_EST", ascending=False).drop_duplicates("code").set_index("code")
capitals = gpd.read_file("raw/places.zip")
capitals = capitals[(capitals["adm0cap"] == 1) & ~capitals["name"].isin(["Bloemfontein", "Cape Town", "Sucre"])]
capitals = capitals.drop_duplicates("adm0_a3").set_index("adm0_a3")
by_hand = {158: (121.57, 25.04), 175: (45.23, -12.78), 638: (55.45, -20.88), 830: (-2.11, 49.19), 474: (-61.07, 14.60), 312: (-61.73, 16.00), 254: (-52.33, 4.94), 732: (-13.20, 27.15), 772: (-171.8, -9.2), 535: (-68.27, 12.15), 728: (31.58, 4.85), 540: (166.45, -22.27), 275: (35.20, 31.90), 304: (-51.72, 64.18)}
codes3 = {158: "TWN", 175: "MYT", 638: "REU", 830: "CHI", 474: "MTQ", 312: "GLP", 254: "GUF", 732: "ESH", 772: "TKL", 535: "BES"}
codes2 = {158: "TW", 175: "YT", 638: "RE", 830: "JE", 474: "MQ", 312: "GP", 254: "GF", 732: "EH", 772: "TK", 535: "BQ"}
rows = []
for code in sorted(set(routes["origin"]) | set(routes["home"])):
    if code in by_hand:
        lon, lat = by_hand[code]
    elif iso.loc[code, "ADM0_A3"] in capitals.index:
        lon, lat = capitals.loc[iso.loc[code, "ADM0_A3"], ["longitude", "latitude"]]
    else:
        middle = iso.loc[code, "geometry"].representative_point()
        lon, lat = middle.x, middle.y
    three = codes3.get(code) or iso.loc[code, "ISO_A3_EH"]
    two = codes2.get(code) or iso.loc[code, "ISO_A2_EH"]
    rows.append({"code": code, "name": clean(names[code]), "iso3": three, "iso2": two, "lon": round(lon, 2), "lat": round(lat, 2)})
places = pd.DataFrame(rows).set_index("code")

# 4. official languages of each place, from the Unicode CLDR
info = json.load(open("raw/languages.json"))["supplemental"]["territoryInfo"]
def official(two):
    spoken = info.get(two, {}).get("languagePopulation", {})
    return {l.split("_")[0] for l, v in spoken.items() if v.get("_officialStatus") in ["official", "de_facto_official"]}
languages = {code: official(two) for code, two in places["iso2"].items()}

# 5. neighbours: two countries whose borders touch on the map
shapes = iso.loc[[c for c in places.index if c in iso.index]]
touching = gpd.GeoDataFrame({"code": shapes.index}, geometry=shapes.geometry.buffer(0.02).values, crs=4326)
pairs = touching.sjoin(touching, predicate="intersects")
neighbours = set(zip(pairs["code_left"], pairs["code_right"]))

# 6. one row for each route
globe = Geod(ellps="WGS84")
a = places.loc[routes["origin"]]
b = places.loc[routes["home"]]
angle, back, metres = globe.inv(a["lon"].to_numpy(), a["lat"].to_numpy(), b["lon"].to_numpy(), b["lat"].to_numpy())
routes["distance_km"] = (metres / 1000).round().astype(int).clip(min=1)
routes["border"] = [int((o, h) in neighbours) for o, h in zip(routes["origin"], routes["home"])]
routes["language"] = [int(bool(languages[o] & languages[h])) for o, h in zip(routes["origin"], routes["home"])]
routes = routes.sort_values("people2024", ascending=False)
table = routes.copy()
table.insert(0, "from_country", places.loc[table["origin"], "name"].values)
table.insert(1, "to_country", places.loc[table["home"], "name"].values)
table.to_csv("data/world_routes.csv", index=False)

# 7. a light file for the page
land = borders[borders["ADM0_A3"] != "ATA"].copy()
land["geometry"] = land.geometry.simplify(0.12)
shapes = []
for row in land.explode(index_parts=False).itertuples():
    if row.geometry.geom_type == "Polygon" and row.geometry.area > 0.08:
        ring = shapely.geometry.polygon.orient(row.geometry, sign=-1.0)
        holes = [[[round(x, 2), round(y, 2)] for x, y in h.coords] for h in ring.interiors]
        shapes.append({"id": row.ISO_A3_EH, "rings": [[[round(x, 2), round(y, 2)] for x, y in ring.exterior.coords]] + holes})
order = {code: i for i, code in enumerate(places.index)}
light = []
for row in routes.itertuples(index=False):
    light.append([order[row.origin], order[row.home], *[getattr(row, f"people{y}") for y in years]])
page = {
    "world": world,
    "places": [[p.name, p.iso3, p.lon, p.lat] for p in places.itertuples(index=False)],
    "living": [living.loc[c].tolist() if c in living.index else [0] * 8 for c in places.index],
    "routes": light,
    "land": shapes,
}
json.dump(page, open("data/world.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(routes), "routes,", len(places), "places,", routes["border"].sum(), "with a border,", routes["language"].sum(), "with a shared language")
