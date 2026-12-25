"""The gravity model on every route in the world, year by year. world.do runs the same models in Stata."""
import json
import numpy as np
import pandas as pd
import pyfixest as pf

years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]
routes = pd.read_csv("data/world_routes.csv")
routes["ln_distance"] = np.log(routes["distance_km"])
results = []
for year in years:
    people = routes[f"people{year}"]
    group = routes[people > 0].copy()
    group["people"] = people[people > 0]
    group["ln_people"] = np.log(group["people"])
    # one effect for each country of origin and one for each country of residence
    model = pf.feols("ln_people ~ ln_distance + border + language | origin + home", group, vcov={"CRV1": "origin + home"})
    counts = pf.fepois("people ~ ln_distance + border + language | origin + home", group, vcov={"CRV1": "origin + home"})
    b = model.coef()
    ranges = model.confint()
    ordered = group.sort_values("distance_km")
    share = ordered["people"].cumsum() / ordered["people"].sum()
    results.append({
        "year": year, "routes": len(group), "r2": round(float(model._r2), 3),
        "distance": round(b["ln_distance"], 5), "low": round(ranges.loc["ln_distance"].iloc[0], 3), "high": round(ranges.loc["ln_distance"].iloc[1], 3),
        "border": round(b["border"], 3), "language": round(b["language"], 3), "poisson_distance": round(counts.coef()["ln_distance"], 3),
        "neighbours": round(100 * (group["border"] * group["people"]).sum() / group["people"].sum(), 1),
        "half_within_km": int(ordered.loc[share >= 0.5, "distance_km"].iloc[0]),
    })
json.dump(results, open("data/world_model.json", "w"), indent=1)
print(pd.DataFrame(results).to_string(index=False))
