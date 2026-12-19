import { useEffect, useMemo, useState } from "react"
import { RankedBars } from "@/components/ranked-bars"
import { TrendChart } from "@/components/trend-chart"
import {
  COUNTRY_CODES,
  countryName,
  data,
  formatValue,
  INDICATORS,
  type IndicatorKey,
  MAX_SELECTED,
  meta,
  points,
  SERIES_COLORS,
} from "@/lib/data"
import { findings, headlineStats } from "@/lib/findings"

/** Links shown in the footer. Fill REPO_URL once the GitHub repo exists. */
const AUTHOR = "Emmaculate Wamboi"
const AUTHOR_URL = "https://www.linkedin.com/in/emmaculatewamboi"
const REPO_URL = "https://github.com/Ewamboi/africa-digital-pulse"

const DEFAULT_COUNTRIES = ["KEN", "NGA", "ZAF", "EGY"]

function readUrlState(): { indicator: IndicatorKey; selected: string[] } {
  const params = new URLSearchParams(window.location.search)
  const i = params.get("i")
  const indicator = INDICATORS.some((item) => item.key === i) ? (i as IndicatorKey) : "internet"
  const fromUrl = (params.get("c") ?? "")
    .split(",")
    .filter((iso) => COUNTRY_CODES.includes(iso))
    .slice(0, MAX_SELECTED)
  return { indicator, selected: fromUrl.length > 0 ? fromUrl : DEFAULT_COUNTRIES }
}

/** Each country keeps its colour slot for as long as it stays selected. */
function assignColors(selected: readonly string[], previous: ReadonlyMap<string, string>) {
  const next = new Map<string, string>()
  for (const iso of selected) {
    const kept = previous.get(iso)
    if (kept) next.set(iso, kept)
  }
  for (const iso of selected) {
    if (next.has(iso)) continue
    const free = SERIES_COLORS.find((color) => ![...next.values()].includes(color))
    if (free) next.set(iso, free)
  }
  return next
}

export function App() {
  const initial = useMemo(readUrlState, [])
  const [indicator, setIndicator] = useState<IndicatorKey>(initial.indicator)
  const [selected, setSelected] = useState<string[]>(initial.selected)
  const [colors, setColors] = useState(() => assignColors(initial.selected, new Map()))
  const [showTable, setShowTable] = useState(false)

  const stats = useMemo(headlineStats, [])
  const notes = useMemo(findings, [])
  const info = meta(indicator)

  useEffect(() => {
    const params = new URLSearchParams({ i: indicator, c: selected.join(",") })
    window.history.replaceState(null, "", `?${params.toString()}`)
  }, [indicator, selected])

  const toggle = (iso: string) => {
    const next = selected.includes(iso)
      ? selected.filter((code) => code !== iso)
      : selected.length < MAX_SELECTED
        ? [...selected, iso]
        : selected
    setSelected(next)
    setColors((previous) => assignColors(next, previous))
  }

  const years = useMemo(() => {
    const set = new Set<number>()
    for (const iso of selected) for (const p of points(indicator, iso)) set.add(p.year)
    return [...set].sort((a, b) => b - a)
  }, [indicator, selected])

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <header className="pt-12 pb-10 sm:pt-16">
        <p className="font-mono text-[12px] tracking-[0.14em] text-[var(--accent)] uppercase">
          A data project by {AUTHOR}
        </p>
        <h1 className="mt-4 text-[clamp(40px,7vw,76px)] leading-[0.95] font-semibold tracking-[-0.03em]">
          Africa Digital <span className="font-hand text-[1.15em] text-[var(--accent)]">Pulse</span>
        </h1>
        <p className="mt-5 max-w-2xl text-[clamp(17px,1.6vw,19px)] text-[var(--text-2)]">
          How connected is Africa? Internet use, mobile phones and electricity across all 54
          countries, from World Bank open data. Pick an indicator, then click countries to compare
          them.
        </p>
      </header>

      <section aria-label="Headline numbers" className="grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="card px-5 py-5">
            <p className="text-[44px] leading-none font-semibold tracking-[-0.03em]">
              {stat.value}
            </p>
            <p className="mt-2 text-[14px] text-[var(--text-2)]">{stat.label}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="findings-title" className="mt-14">
        <h2 id="findings-title" className="section-title">
          What the data says
        </h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {notes.map((note, i) => (
            <article key={note.title} className="card flex gap-4 px-5 py-5">
              <span className="font-mono text-[13px] text-[var(--accent)]">0{i + 1}</span>
              <div>
                <h3 className="text-[17px] font-semibold">{note.title}</h3>
                <p className="mt-1.5 text-[15px] text-[var(--text-2)]">{note.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="explore-title" className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="explore-title" className="section-title">
              Explore
            </h2>
            <p className="mt-2 max-w-xl text-[14px] text-[var(--muted)]">{info.definition}</p>
          </div>
          <div
            role="tablist"
            aria-label="Indicator"
            className="flex rounded-full border border-[var(--line)] bg-[var(--surface)] p-1"
          >
            {INDICATORS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={item.key === indicator}
                onClick={() => setIndicator(item.key)}
                className="rounded-full px-4 py-1.5 text-[14px] transition-colors hover:text-[var(--text)] aria-selected:bg-[var(--accent)] aria-selected:font-semibold aria-selected:text-[#140f1c]"
              >
                {item.short}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
          <div className="card min-w-0 px-4 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[17px] font-semibold">
                {info.label} over time{" "}
                <span className="font-normal text-[var(--muted)]">({info.unit})</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowTable((value) => !value)}
                className="rounded-full border border-[var(--line)] px-3 py-1 text-[13px] text-[var(--text-2)] hover:border-[var(--accent)] hover:text-[var(--text)]"
              >
                {showTable ? "Show chart" : "Show table"}
              </button>
            </div>

            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Countries in the chart">
              {selected.map((iso) => (
                <li key={iso}>
                  <button
                    type="button"
                    onClick={() => toggle(iso)}
                    className="flex items-center gap-2 rounded-full border border-[var(--line)] py-1 pr-2.5 pl-2 text-[13px] hover:border-[var(--text-2)]"
                    aria-label={`Remove ${countryName(iso)}`}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: colors.get(iso) }}
                    />
                    {countryName(iso)}
                    <span aria-hidden="true" className="text-[var(--muted)]">
                      ×
                    </span>
                  </button>
                </li>
              ))}
              <li className="flex items-center gap-2 py-1 text-[13px] text-[var(--muted)]">
                <span className="h-0.5 w-4 rounded bg-[#8a8296]" /> Africa median
              </li>
            </ul>

            <div className="mt-4">
              {showTable ? (
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full text-[13px]">
                    <thead className="sticky top-0 bg-[var(--surface)] text-left text-[var(--muted)]">
                      <tr>
                        <th className="py-2 pr-4 font-normal">Year</th>
                        {selected.map((iso) => (
                          <th key={iso} className="py-2 pr-4 text-right font-normal">
                            {countryName(iso)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums">
                      {years.map((year) => (
                        <tr key={year} className="border-t border-[var(--line)]">
                          <td className="py-1.5 pr-4">{year}</td>
                          {selected.map((iso) => {
                            const value = data.indicators[indicator].series[iso]?.[String(year)]
                            return (
                              <td key={iso} className="py-1.5 pr-4 text-right">
                                {value === undefined ? "–" : formatValue(indicator, value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <TrendChart indicator={indicator} selected={selected} colors={colors} />
              )}
            </div>
          </div>

          <div className="card min-w-0 px-3 py-5 sm:px-5">
            <h3 className="px-2 text-[17px] font-semibold">
              Every country, ranked{" "}
              <span className="font-normal text-[var(--muted)]">({info.unit})</span>
            </h3>
            <div className="mt-3">
              <RankedBars
                indicator={indicator}
                selected={selected}
                colors={colors}
                onToggle={toggle}
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="method-title" className="mt-14 grid gap-8 md:grid-cols-[1fr_2fr]">
        <h2 id="method-title" className="section-title">
          How this was made
        </h2>
        <div className="space-y-3 text-[15px] text-[var(--text-2)]">
          <p>
            <strong className="text-[var(--text)]">Source.</strong> {data.source}, downloaded on{" "}
            {data.fetched} with a small Python script. The page uses a saved copy, so it loads fast
            and works even when the API is down.
          </p>
          <p>
            <strong className="text-[var(--text)]">Africa median.</strong> The middle country each
            year, not weighted by population, so small and large countries count equally. It is only
            shown for years where at least 45 of 54 countries report.
          </p>
          <p>
            <strong className="text-[var(--text)]">Gaps.</strong> Countries report on different
            schedules, so the latest year varies. Lines break where a year is missing rather than
            guessing a value.
          </p>
          <p>
            <strong className="text-[var(--text)]">Findings.</strong> Every sentence in “What the
            data says” is calculated from the data, so it stays accurate when the data is refreshed.
          </p>
        </div>
      </section>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-[14px] text-[var(--muted)]">
        <p>
          Built by{" "}
          <a href={AUTHOR_URL} className="text-[var(--text)] underline-offset-4 hover:underline">
            {AUTHOR}
          </a>
          , Research &amp; Insights Analyst, Nairobi.
        </p>
        {REPO_URL && (
          <a href={REPO_URL} className="text-[var(--text)] underline-offset-4 hover:underline">
            Code on GitHub ↗
          </a>
        )}
      </footer>
    </div>
  )
}
