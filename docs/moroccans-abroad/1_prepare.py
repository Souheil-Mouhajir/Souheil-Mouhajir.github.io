"""Builds data/maghreb_abroad.csv: one row for each origin, country of residence and year."""
import json
import geopandas as gpd
import numpy as np
import pandas as pd
from pyproj import Geod

years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]
origins = {504: "Morocco", 12: "Algeria", 788: "Tunisia"}

# 1. United Nations: people from each country of origin, by country of residence
sheet = pd.read_excel("raw/undesa.xlsx", sheet_name="Table 1", header=None, skiprows=11)
sheet = sheet[sheet[6].isin(origins) & (sheet[4] < 900)]
parts = []
for i, year in enumerate(years):
    part = pd.DataFrame()
    part["origin"] = sheet[6].map(origins)
    part["country"] = sheet[1].str.replace("*", "", regex=False).str.strip()
    part["code"] = sheet[4].astype(int)
    part["year"] = year
    part["people"] = sheet[7 + i].astype(int)
    part["men"] = sheet[15 + i].astype(int)
    part["women"] = sheet[23 + i].astype(int)
    parts.append(part)
table = pd.concat(parts)
short = {"Bolivia (Plurinational State of)": "Bolivia", "Venezuela (Bolivarian Republic of)": "Venezuela", "Iran (Islamic Republic of)": "Iran", "Syrian Arab Republic": "Syria", "Republic of Korea": "South Korea", "Russian Federation": "Russia"}
table["country"] = table["country"].replace(short)

# 2. country codes, from Natural Earth
borders = gpd.read_file("raw/borders.zip")
borders["code"] = pd.to_numeric(borders["ISO_N3_EH"], errors="coerce")
codes = borders[borders["code"] > 0].drop_duplicates("code").set_index("code")["ISO_A3_EH"]
table["iso3"] = table["code"].map(codes)

# 3. distance on the globe between capitals
places = gpd.read_file("raw/places.zip")
places = places[(places["adm0cap"] == 1) & ~places["name"].isin(["Bloemfontein", "Cape Town", "Sucre"])]
capitals = places.drop_duplicates("adm0_a3").set_index("adm0_a3")[["name", "longitude", "latitude"]].round(3)
capitals.loc["GIB"] = ["Gibraltar", -5.35, 36.14]
capitals.loc["NCL"] = ["Noumea", 166.45, -22.27]
capitals.loc["REU"] = ["Saint-Denis", 55.45, -20.88]
capitals.loc["GUF"] = ["Cayenne", -52.33, 4.94]
table = table.merge(capitals.rename(columns={"name": "capital"}), left_on="iso3", right_index=True, how="left")
home = capitals.loc[["MAR", "DZA", "TUN"]].set_axis(["Morocco", "Algeria", "Tunisia"])
globe = Geod(ellps="WGS84")
angle, back, metres = globe.inv(table["origin"].map(home["longitude"]).to_numpy(float), table["origin"].map(home["latitude"]).to_numpy(float), table["longitude"].to_numpy(float), table["latitude"].to_numpy(float))
table["distance_km"] = np.round(metres / 1000)

# 4. population and income in the same year, from the World Bank
def world_bank(name):
    rows = []
    for year in years:
        for r in json.load(open(f"raw/{name}-{year}.json"))[1]:
            rows.append((r["countryiso3code"], year, r["value"]))
    return pd.DataFrame(rows, columns=["iso3", "year", name]).dropna()
table = table.merge(world_bank("population"), on=["iso3", "year"], how="left")
table = table.merge(world_bank("income"), on=["iso3", "year"], how="left")
table["income"] = table["income"].round()

# 5. countries where French or Arabic is an official language
french = ["FRA", "BEL", "CAN", "CHE", "LUX", "SEN", "GAB", "GIN", "NCL"]
arabic = ["TUN", "LBY", "ARE", "KWT", "QAT", "BHR", "EGY", "IRQ", "MRT"]
morocco = table["origin"] == "Morocco"
table.loc[morocco, "language"] = table.loc[morocco, "iso3"].isin(french + arabic).astype(int)

table = table.sort_values(["origin", "year", "people"], ascending=[True, True, False])
table.to_csv("data/maghreb_abroad.csv", index=False)
moroccans = table[table["origin"] == "Morocco"]
moroccans.drop(columns="origin").astype({"language": int}).to_csv("data/moroccans_abroad.csv", index=False)
