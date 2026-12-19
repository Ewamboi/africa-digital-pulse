import raw from "@/data/pulse.json"

/** Series colours, validated for colour-blind safety on the dark surface. Fixed order. */
export const SERIES_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05"] as const
export const MAX_SELECTED = SERIES_COLORS.length

export type IndicatorKey = "internet" | "mobile" | "electricity"

export type IndicatorMeta = {
  readonly key: IndicatorKey
  readonly label: string
  readonly short: string
  readonly unit: string
  readonly definition: string
}

export const INDICATORS: readonly IndicatorMeta[] = [
  {
    key: "internet",
    label: "Internet use",
    short: "Internet",
    unit: "% of people",
    definition:
      "Share of the population that used the internet in the last three months, from any device.",
  },
  {
    key: "mobile",
    label: "Mobile subscriptions",
    short: "Mobile",
    unit: "per 100 people",
    definition:
      "Active mobile phone subscriptions per 100 people. It can pass 100 because many people carry more than one SIM card.",
  },
  {
    key: "electricity",
    label: "Electricity access",
    short: "Electricity",
    unit: "% of people",
    definition: "Share of the population with access to electricity.",
  },
]

type Series = Readonly<Record<string, number>>

type RawData = {
  readonly source: string
  readonly fetched: string
  readonly countries: Readonly<Record<string, string>>
  readonly indicators: Readonly<
    Record<
      IndicatorKey,
      {
        readonly code: string
        readonly name: string
        readonly series: Readonly<Record<string, Series>>
      }
    >
  >
}

export const data = raw as RawData
export const COUNTRY_CODES = Object.keys(data.countries)
export const countryName = (iso: string): string => data.countries[iso] ?? iso

export function meta(key: IndicatorKey): IndicatorMeta {
  const found = INDICATORS.find((item) => item.key === key)
  if (!found) throw new Error(`Unknown indicator: ${key}`)
  return found
}

export function seriesFor(key: IndicatorKey, iso: string): Series {
  return data.indicators[key].series[iso] ?? {}
}

export type Point = { readonly year: number; readonly value: number }

/** A country's values as points sorted by year. */
export function points(key: IndicatorKey, iso: string): Point[] {
  return Object.entries(seriesFor(key, iso))
    .map(([year, value]) => ({ year: Number(year), value }))
    .sort((a, b) => a.year - b.year)
}

export function latest(key: IndicatorKey, iso: string): Point | undefined {
  return points(key, iso).at(-1)
}

export function valueIn(key: IndicatorKey, iso: string, year: number): number | undefined {
  return seriesFor(key, iso)[String(year)]
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

/** Years in which at least this many countries report, so a median is meaningful. */
const MIN_REPORTING = 45

/** The Africa-wide median (of countries, not population-weighted) by year. */
export function africaMedian(key: IndicatorKey): Point[] {
  const byYear = new Map<number, number[]>()
  for (const iso of COUNTRY_CODES) {
    for (const point of points(key, iso)) {
      byYear.set(point.year, [...(byYear.get(point.year) ?? []), point.value])
    }
  }
  return [...byYear.entries()]
    .filter(([, values]) => values.length >= MIN_REPORTING)
    .map(([year, values]) => ({ year, value: median(values) }))
    .sort((a, b) => a.year - b.year)
}

/** The most recent year with near-full coverage. */
export function referenceYear(key: IndicatorKey): number {
  return africaMedian(key).at(-1)?.year ?? new Date().getFullYear()
}

export type Ranked = {
  readonly iso: string
  readonly name: string
  readonly year: number
  readonly value: number
}

/** Every country's latest value, highest first. */
export function ranking(key: IndicatorKey): Ranked[] {
  return COUNTRY_CODES.flatMap((iso) => {
    const point = latest(key, iso)
    return point ? [{ iso, name: countryName(iso), ...point }] : []
  }).sort((a, b) => b.value - a.value)
}

export function formatValue(key: IndicatorKey, value: number): string {
  const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
  return key === "mobile" ? `${rounded}` : `${rounded}%`
}
