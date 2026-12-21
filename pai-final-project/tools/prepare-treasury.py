"""Convert downloaded 1990–2025 Treasury data into dated 10-year rates.

The most recent 20% is written separately and never summarized here.
Run with: python3 tools/prepare-treasury.py
"""
import csv
import json
import math
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

ns = {"a": "http://www.w3.org/2005/Atom", "d": "http://schemas.microsoft.com/ado/2007/08/dataservices"}
rates = []
missing_ten_year_dates = []
with Path("/tmp/pai_treasury_1990_2023.csv").open(newline="") as file:
    for row in csv.DictReader(file):
        if row["10 yr"]:
            rates.append({"date": datetime.strptime(row["date"], "%m/%d/%Y").date().isoformat(), "rate": float(row["10 yr"])})
        else:
            missing_ten_year_dates.append(row["date"])
for year in (2024, 2025):
    root = ET.parse(f"/tmp/pai_treasury_{year}.xml").getroot()
    for entry in root.findall("a:entry", ns):
        date = entry.findtext(".//d:NEW_DATE", namespaces=ns)
        rate = entry.findtext(".//d:BC_10YEAR", namespaces=ns)
        if date and rate:
            rates.append({"date": date[:10], "rate": float(rate)})
rates.sort(key=lambda row: row["date"])
if len(rates) < 8000 or len({row["date"] for row in rates}) != len(rates):
    raise ValueError("Missing or duplicate Treasury dates")
if missing_ten_year_dates != ["10/11/2010"]:
    raise ValueError(f"Unexpected missing 10-year rates: {missing_ten_year_dates}")

# The eligible predictions start at index 2: two prior rates are needed.
eligible = len(rates) - 2
test_count = math.ceil(eligible * 0.20)
first_test_target = len(rates) - test_count
# Include the two context rates so the test file can define its first event.
train = rates[:first_test_target]
test = rates[first_test_target - 2:]
Path("app/treasury-train-1990-2025.json").write_text(json.dumps(train, separators=(",", ":")) + "\n")
Path("app/treasury-test-1990-2025.json").write_text(json.dumps(test, separators=(",", ":")) + "\n")
print(f"Published dates: {len(rates)}; training targets: {len(train)-2}; locked test targets: {test_count}")
print(f"Training date range: {train[0]['date']} to {train[-1]['date']}")
