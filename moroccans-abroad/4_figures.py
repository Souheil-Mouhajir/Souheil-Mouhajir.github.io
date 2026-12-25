"""Draws the still maps: Moroccans in four years, and the three Maghreb countries side by side."""
import geopandas as gpd
import matplotlib.pyplot as plt
import pandas as pd
from matplotlib import font_manager
from shapely.geometry import box

for weight in ["Regular", "Bold"]:
    font_manager.fontManager.addfont(f"fonts/AlegreyaSans-{weight}.ttf")
plt.rcParams["font.family"] = "Alegreya Sans"
table = pd.read_csv("data/maghreb_abroad.csv")
borders = gpd.read_file("raw/borders.zip")
borders["geometry"] = borders.geometry.make_valid()
borders = borders.clip(box(-60, 0, 70, 80))
homes = {"Morocco": ("MAR", -6.836, 34.025, "Rabat"), "Algeria": ("DZA", 3.049, 36.765, "Algiers"), "Tunisia": ("TUN", 10.18, 36.803, "Tunis")}

def draw(ax, origin, year, special):
    code, lon, lat, city = homes[origin]
    centred = f"+proj=aeqd +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=km"
    land = borders.to_crs(centred)
    land.plot(ax=ax, color="gainsboro", edgecolor="white", linewidth=0.5)
    land[land["ADM0_A3"] == code].plot(ax=ax, color="darkgrey", edgecolor="white", linewidth=0.5)
    rows = table[(table["origin"] == origin) & (table["year"] == year) & (table["people"] >= 5000)]
    rows = rows.dropna(subset=["longitude"]).sort_values("people", ascending=False)
    points = gpd.GeoSeries(gpd.points_from_xy(rows["longitude"], rows["latitude"]), crs=4326).to_crs(centred)
    for name, people, point in zip(rows["country"], rows["people"], points):
        colour = "firebrick" if name == special else "black"
        # the area of the circle follows the number of people
        radius = 330 * (people / 1000000) ** 0.5
        ax.plot([0, point.x], [0, point.y], color=colour, linewidth=0.9, zorder=3)
        ax.add_patch(plt.Circle((point.x, point.y), radius, facecolor=colour, edgecolor="white", linewidth=0.9, zorder=4))
    ax.scatter([0], [0], s=26, color="black", marker="s", zorder=5)
    ax.set_axis_off()

figure, axes = plt.subplots(1, 4, figsize=(14, 5.2))
for ax, year in zip(axes, [1990, 2000, 2010, 2024]):
    draw(ax, "Morocco", year, "Spain")
    ax.set_xlim(-1000, 2300)
    ax.set_ylim(-600, 2900)
    ax.set_title(str(year), fontsize=19, weight="bold", loc="left")
    rows = table[(table["origin"] == "Morocco") & (table["year"] == year)]
    ax.text(0, -0.07, f"{rows['people'].sum() / 1000000:.1f} million abroad", transform=ax.transAxes, fontsize=14)
    spain = rows.loc[rows["country"] == "Spain", "people"].iloc[0]
    ax.text(0, -0.14, f"Spain {spain:,}", transform=ax.transAxes, fontsize=14, color="firebrick")
figure.subplots_adjust(wspace=0.05)
figure.savefig("figures/four-years.png", dpi=150, bbox_inches="tight", facecolor="white")

for origin in homes:
    figure, ax = plt.subplots(figsize=(5, 5))
    draw(ax, origin, 2024, "France")
    ax.set_xlim(-1700, 1900)
    ax.set_ylim(-700, 2900)
    figure.savefig(f"figures/{origin.lower()}.png", dpi=150, bbox_inches="tight", facecolor="white")
