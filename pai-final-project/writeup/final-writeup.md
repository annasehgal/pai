---
title: "Do Large Treasury Rate Moves Cluster?"
author: "Anna Sehgal · Probability for AI, Fall 2026"
fontsize: 11pt
geometry: margin=0.78in
colorlinks: true
urlcolor: blue
---

## The question

Are large changes in the U.S. 10-year Treasury rate more likely after another large change? This matters to people managing bonds because another sharp rate change could affect the value and risk of what they hold. Before examining the rates, I was **70% sure** that a large move would be more likely after another large move.

## The data

I used **9,005 available daily 10-year Treasury rates from January 1990 through December 2025**, published by the U.S. Treasury. A large move means the rate changed by at least **0.10 percentage points** between consecutive available observations. Weekends and holidays have no observations. One dated row, October 11, 2010, has no 10-year value, so I excluded it without filling in a rate. I left out 2026 because an earlier, smaller test using that year had already been opened.

## The model

For each eligible date, the outcome is either a large move or no large move, like a Bernoulli random variable. My model has two parameters. The first is the chance of a large move when the previous observation also had one. The second is the chance after any other move. I estimated each from its training count, adding one imagined large move and one imagined ordinary move so a sparse category could not receive a probability of exactly zero or one. A simpler baseline uses one chance for every date. This is a model of association, not a claim that one move causes the next.

## The test

I split eligible dates in time order. The first **7,202** were used to estimate the parameters. I locked away the final **1,801** dates, from October 16, 2018 through December 31, 2025, and opened them once after fitting the model. I compared the two-parameter model with the baseline using **score**, the base-10 log likelihood of the locked outcomes. Higher scores are better.

\newpage

## Results

![Large moves occurred on 19.8% of test dates after a large move and 8.5% after other moves.](locked-test-rates.png){width=85%}

Large moves followed **34 of 172** large moves and **138 of 1,629** other moves in the locked test set. The measured outcome is a change of at least 0.10 percentage points in the 10-year Treasury rate.

The training data gave fitted chances of **14.2%** after a large move and **8.9%** after another move. On the locked test dates, the two-parameter model scored **-243.32**, compared with **-246.47** for the baseline. The higher score means the two-parameter model predicted these dates better.

## How sure am I?

The locked test result supports my original guess, and I trust that the pattern appears in these historical data. I would study when it appears and check future years before relying on it because interest-rate conditions changed across these decades. Treasury also changed its yield-curve method in 2021. My first attempt used only 2026 rates and had just five test dates after a large move. That was too few to judge the question well, so I used the larger historical sample with a fresh locked test. A future test with little difference between the two groups would change my mind.

## Sources

U.S. Department of the Treasury, Daily Treasury Par Yield Curve Rates. [1990-2023 archive](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rate-archives/par-yield-curve-rates-1990-2023.csv), [2024 XML feed](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=2024), and [2025 XML feed](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=2025). U.S. federal government data, public domain in the United States.
