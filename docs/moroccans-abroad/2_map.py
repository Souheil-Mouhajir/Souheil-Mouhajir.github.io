"""Builds data/map.json for the interactive map: borders and capitals, in kilometres from Rabat."""
import json
import geopandas as gpd
import pandas as pd

centred = "+proj=aeqd +lat_0=34.025 +lon_0=-6.836 +datum=WGS84 +units=km"
borders = gpd.read_file("raw/borders.zip")
borders["geometry"] = borders.geometry.make_valid().segmentize(1).to_crs(centred).simplify(9)

def path(shape):
    text = ""
    for polygon in getattr(shape, "geoms", [shape]):
        if polygon.geom_type != "Polygon" or polygon.area < 400:
            continue
        for ring in [polygon.exterior, *polygon.interiors]:
            corners = [f"{x:.0f} {-y:.0f}" for x, y in ring.coords]
            text = text + "M" + "L".join(corners) + "Z"
    return text

land = {}
for row in borders.itertuples():
    text = path(row.geometry)
    if text:
        land[row.ADM0_A3] = text

table = pd.read_csv("data/moroccans_abroad.csv")
latest = table[table["year"] == 2024]
points = gpd.GeoSeries(gpd.points_from_xy(latest["longitude"], latest["latitude"]), crs=4326, index=latest.index).to_crs(centred)
countries = []
for i, row in latest.iterrows():
    history = table[table["code"] == row["code"]].sort_values("year")
    countries.append({"name": row["country"], "capital": row["capital"], "km": int(row["distance_km"]), "x": round(points[i].x), "y": round(-points[i].y), "men": history["men"].tolist(), "women": history["women"].tolist()})
json.dump({"land": land, "countries": countries}, open("data/map.json", "w"), ensure_ascii=False, separators=(",", ":"))
