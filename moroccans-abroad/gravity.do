* Why do Moroccans live where they live? A gravity model, 1990 to 2024.
* Run this file from the main folder of the project.
clear all
log using "gravity.log", replace text
import delimited "data/moroccans_abroad.csv", varnames(1)

* natural logs, so that the coefficients read as percentages
* countries with zero Moroccans in a year drop out here
generate ln_people     = ln(people)
generate ln_distance   = ln(distance_km)
generate ln_population = ln(population)
generate ln_income     = ln(income)
label variable ln_distance   "Distance from Rabat (log)"
label variable ln_population "Population (log)"
label variable ln_income     "Income per person (log)"
label variable language      "French or Arabic is official"
summarize people distance_km population income language if year == 2024

* 1. the year 2024, first with distance and size, then with income and language
regress ln_people ln_distance ln_population if year == 2024, vce(robust)
estimates store size
regress ln_people ln_distance ln_population ln_income language if year == 2024, vce(robust)
estimates store full

* 2. the same without Israel
regress ln_people ln_distance ln_population ln_income language if year == 2024 & iso3 != "ISR", vce(robust)
estimates store no_israel

* 3. Poisson on the counts
poisson people ln_distance ln_population ln_income language if year == 2024, vce(robust)
estimates store counts
estimates table size full no_israel counts, b(%9.2f) se(%9.2f) stats(N r2)

* 4. does distance matter less with time? one model for each year
foreach y in 1990 1995 2000 2005 2010 2015 2020 2024 {
    display "Year `y'"
    regress ln_people ln_distance ln_population ln_income language if year == `y', vce(robust)
}

* 5. all years together, errors grouped by country
regress ln_people ln_distance ln_population ln_income language i.year, vce(cluster code)

* 6. which countries have more Moroccans than the model expects in 2024?
estimates restore full
predict expected if e(sample), xb
generate gap = ln_people - expected
gsort -gap
list country people gap in 1/8, clean noobs

log close
