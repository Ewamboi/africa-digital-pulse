# Africa Digital Pulse

**How connected is Africa?** An interactive look at internet use, mobile subscriptions and
electricity access across all 54 African countries, built on World Bank open data.

![Africa Digital Pulse: headline numbers, findings and an interactive trend chart](docs/screenshot.png)

## What it does

- **Headline numbers and findings:** written in plain English and calculated from the data, so
  they stay accurate whenever the data is refreshed.
- **Trend chart:** compare up to four countries against the Africa median. Hover to read exact
  values, or switch to a table.
- **Ranked list:** every country ranked by its latest value, with a search box. Click a country to
  add it to the chart.
- **Shareable views:** the indicator and the countries you pick are saved in the URL.

## Questions it answers

1. How fast is Africa getting online, and which countries are moving fastest?
2. Phone subscriptions are near-universal in many countries, so why is internet use still low?
3. How much does access to electricity hold internet use back?

## Data and method

| Indicator                      | World Bank code  | Unit            |
| ------------------------------ | ---------------- | --------------- |
| Individuals using the Internet | `IT.NET.USER.ZS` | % of population |
| Mobile cellular subscriptions  | `IT.CEL.SETS.P2` | per 100 people  |
| Access to electricity          | `EG.ELC.ACCS.ZS` | % of population |

- **Source:** World Bank, World Development Indicators (CC BY 4.0), covering the 54 African UN member states.
- **Africa median:** the middle country each year, not weighted by population. It is shown only for
  years in which at least 45 of the 54 countries report.
- **Gaps:** countries report on different schedules, so a country's latest year can differ. Lines break
  where a year is missing instead of filling it in.
- **Snapshot:** the app ships a saved copy of the data (`src/data/pulse.json`), so it loads fast and
  does not depend on the API being up.

## Run it

```bash
bun install
bun run dev        # http://127.0.0.1:5180
bun run data       # refresh the data from the World Bank API (Python 3, no extra packages)
bun run build
```

Built with React, TypeScript, Tailwind CSS and Vite. The charts are drawn by hand in SVG and use
no chart library. Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## Author

Emmaculate Wamboi, Research & Insights Analyst, Nairobi.
[LinkedIn](https://www.linkedin.com/in/emmaculatewamboi)
