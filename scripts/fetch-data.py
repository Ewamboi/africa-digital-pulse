"""Download African country data from the World Bank open data API.

Writes src/data/pulse.json. Run again to refresh:  python3 scripts/fetch-data.py
Source: World Bank World Development Indicators (CC BY 4.0).
"""

import json
import time
import urllib.request
from datetime import date
from pathlib import Path

INDICATORS = {
    "internet": "IT.NET.USER.ZS",  # Individuals using the Internet (% of population)
    "mobile": "IT.CEL.SETS.P2",  # Mobile cellular subscriptions (per 100 people)
    "electricity": "EG.ELC.ACCS.ZS",  # Access to electricity (% of population)
}

# The 54 African Union-recognised UN member states (ISO 3166 alpha-3).
AFRICA = (
    "DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COD COG CIV DJI EGY GNQ ERI SWZ ETH "
    "GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA "
    "STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE"
).split()

FIRST_YEAR = 2000

# Everyday names in place of the World Bank's catalogue style ("Egypt, Arab Rep.").
DISPLAY_NAMES = {
    "EGY": "Egypt",
    "GMB": "The Gambia",
    "COD": "DR Congo",
    "COG": "Republic of the Congo",
    "CIV": "Côte d'Ivoire",
    "STP": "São Tomé and Príncipe",
    "CPV": "Cabo Verde",
    "SWZ": "Eswatini",
}


def fetch(code: str) -> tuple[str, list[dict]]:
    url = (
        f"https://api.worldbank.org/v2/country/all/indicator/{code}"
        f"?format=json&per_page=20000&date={FIRST_YEAR}:{date.today().year}"
    )
    request = urllib.request.Request(url, headers={"User-Agent": "africa-digital-pulse/1.0"})
    payload = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                payload = json.load(response)
            break
        except Exception as error:  # noqa: BLE001 - the API is flaky; retry, then skip
            print(f"  {code}: attempt {attempt + 1} failed ({error})")
            time.sleep(5 * (attempt + 1))
    if payload is None:
        return "", []
    if len(payload) < 2 or not payload[1]:
        return "", []
    rows = [r for r in payload[1] if r["countryiso3code"] in AFRICA]
    name = rows[0]["indicator"]["value"] if rows else ""
    return name, [r for r in rows if r["value"] is not None]


def main() -> None:
    countries: dict[str, str] = {}
    indicators: dict[str, dict] = {}
    for key, code in INDICATORS.items():
        name, rows = fetch(code)
        if not rows:
            print(f"skip {key} ({code}): no data")
            continue
        series: dict[str, dict[str, float]] = {}
        for r in rows:
            iso = r["countryiso3code"]
            countries[iso] = DISPLAY_NAMES.get(iso, r["country"]["value"])
            series.setdefault(iso, {})[r["date"]] = round(float(r["value"]), 2)
        indicators[key] = {"code": code, "name": name, "series": series}
        print(f"{key}: {len(series)} countries, {len(rows)} values")

    out = {
        "source": "World Bank, World Development Indicators (CC BY 4.0)",
        "fetched": date.today().isoformat(),
        "countries": dict(sorted(countries.items(), key=lambda kv: kv[1])),
        "indicators": indicators,
    }
    path = Path(__file__).resolve().parent.parent / "src" / "data" / "pulse.json"
    path.write_text(json.dumps(out, separators=(",", ":")))
    print(f"wrote {path} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
