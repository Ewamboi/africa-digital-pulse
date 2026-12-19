import { useMemo, useState } from "react"
import { formatValue, type IndicatorKey, MAX_SELECTED, ranking, referenceYear } from "@/lib/data"

const BASE_BAR = "#6c5a8f"

/** All 54 countries ranked by their latest value. Click a row to compare it. */
export function RankedBars({
  indicator,
  selected,
  colors,
  onToggle,
}: {
  readonly indicator: IndicatorKey
  readonly selected: readonly string[]
  readonly colors: ReadonlyMap<string, string>
  readonly onToggle: (iso: string) => void
}) {
  const [query, setQuery] = useState("")
  const rows = useMemo(() => ranking(indicator), [indicator])
  const refYear = referenceYear(indicator)
  const max = Math.max(100, ...rows.map((row) => row.value))
  const visible = rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))
  const full = selected.length >= MAX_SELECTED

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a country…"
          aria-label="Find a country"
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[14px] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] sm:w-64"
        />
        <p className="text-[13px] text-[var(--muted)]">
          {full
            ? `Comparing ${MAX_SELECTED}, the most at once. Remove one to add another.`
            : "Click a country to add it to the chart."}
        </p>
      </div>

      <ol className="max-h-[500px] overflow-y-auto pr-1" aria-label="Countries ranked">
        {visible.map((row) => {
          const rank = rows.indexOf(row) + 1
          const color = colors.get(row.iso)
          const isSelected = color !== undefined
          const disabled = !isSelected && full
          return (
            <li key={row.iso}>
              <button
                type="button"
                onClick={() => onToggle(row.iso)}
                disabled={disabled}
                aria-pressed={isSelected}
                className="group grid w-full grid-cols-[2rem_9rem_1fr_3.5rem] items-center gap-3 rounded-md px-2 py-[5px] text-left text-[13px] transition-colors hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:hover:bg-transparent sm:grid-cols-[2rem_11rem_1fr_4rem]"
              >
                <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {rank}
                </span>
                <span
                  className={`truncate ${isSelected ? "font-semibold text-[var(--text)]" : "text-[var(--text-2)]"}`}
                >
                  {row.name}
                </span>
                <span className="relative h-3">
                  <span
                    className="absolute inset-y-0 left-0 rounded-r-[4px] transition-[width,background-color] duration-500"
                    style={{
                      width: `${Math.max(0.5, (row.value / max) * 100)}%`,
                      background: color ?? BASE_BAR,
                    }}
                  />
                </span>
                <span className="text-right font-mono tabular-nums">
                  {formatValue(indicator, row.value)}
                  {row.year !== refYear && (
                    <sup
                      className="ml-0.5 text-[9px] text-[var(--muted)]"
                      title={`Latest data: ${row.year}`}
                    >
                      {String(row.year).slice(2)}
                    </sup>
                  )}
                </span>
              </button>
            </li>
          )
        })}
        {visible.length === 0 && (
          <li className="px-2 py-6 text-[14px] text-[var(--muted)]">
            No country matches “{query}”.
          </li>
        )}
      </ol>
      <p className="mt-3 text-[12px] text-[var(--muted)]">
        Latest data is {refYear} unless marked: a small number such as <sup>22</sup> means 2022.
      </p>
    </div>
  )
}
