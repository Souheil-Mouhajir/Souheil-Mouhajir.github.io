"""The gravity model in Python, year by year. gravity.do runs the same models in Stata."""
import json
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

table = pd.read_csv("data/moroccans_abroad.csv")
table = table[table["people"] > 0].dropna(subset=["population", "income"]).copy()
table["ln_people"] = np.log(table["people"])
table["ln_distance"] = np.log(table["distance_km"])
table["ln_population"] = np.log(table["population"])
table["ln_income"] = np.log(table["income"])
formula = "ln_people ~ ln_distance + ln_population + ln_income + language"

by_year = []
for year, group in table.groupby("year"):
    model = smf.ols(formula, group).fit(cov_type="HC1", use_t=True)
    low, high = model.conf_int().loc["ln_distance"]
    by_year.append({"year": int(year), "n": int(model.nobs), "r2": round(model.rsquared, 3), "distance": round(model.params["ln_distance"], 3), "low": round(low, 3), "high": round(high, 3)})
    if year == 2024:
        print(model.summary())
        group = group.assign(expected=np.exp(model.fittedvalues))
        fit = group[["country", "people", "expected"]].round().astype({"people": int, "expected": int}).to_dict("records")

pooled = smf.ols(formula + " + C(year)", table).fit(cov_type="cluster", cov_kwds={"groups": table["code"]}, use_t=True)
print(pooled.summary())
print(pd.DataFrame(by_year).to_string(index=False))
json.dump({"by_year": by_year, "fit": fit}, open("data/model.json", "w"), ensure_ascii=False, indent=1)
