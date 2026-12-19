import { useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  africaMedian,
  countryName,
  formatValue,
  type IndicatorKey,
  meta,
  type Point,
  points,
} from "@/lib/data"

type Line = {
  readonly id: string
  readonly label: string
  readonly color: string
  readonly points: readonly Point[]
  readonly reference?: boolean
}

const HEIGHT = 420
const PAD = { top: 16, right: 132, bottom: 32, left: 44 }
const NEUTRAL = "#8a8296"

function niceMax(value: number): number {
  if (value <= 100) return 100
  return Math.ceil(value / 50) * 50
}

/** Push end labels apart so they never overlap. */
function spreadLabels(ys: readonly number[], gap = 16): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y)
  for (let k = 1; k < order.length; k++) {
    const prev = order[k - 1]
    const cur = order[k]
    if (prev && cur && cur.y - prev.y < gap) cur.y = prev.y + gap
  }
  const out = new Array<number>(ys.length)
  for (const { y, i } of order) out[i] = y
  return out
}

export function TrendChart({
  indicator,
  selected,
  colors,
}: {
  readonly indicator: IndicatorKey
  readonly selected: readonly string[]
  readonly colors: ReadonlyMap<string, string>
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  const [hoverYear, setHoverYear] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    setWidth(Math.max(280, el.clientWidth))
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(280, entry.contentRect.width))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const lines: Line[] = useMemo(
    () => [
      {
        id: "median",
        label: "Africa median",
        color: NEUTRAL,
        points: africaMedian(indicator),
        reference: true,
      },
      ...selected.map((iso) => ({
        id: iso,
        label: countryName(iso),
        color: colors.get(iso) ?? NEUTRAL,
        points: points(indicator, iso),
      })),
    ],
    [indicator, selected, colors],
  )

  const all = lines.flatMap((line) => line.points)
  const minYear = Math.min(...all.map((p) => p.year))
  const maxYear = Math.max(...all.map((p) => p.year))
  const yMax = niceMax(Math.max(...all.map((p) => p.value)))
  const compact = width < 560
  const pad = { ...PAD, right: compact ? 16 : PAD.right }
  const plotW = width - pad.left - pad.right
  const plotH = HEIGHT - pad.top - pad.bottom

  const x = (year: number) => pad.left + ((year - minYear) / Math.max(1, maxYear - minYear)) * plotW
  const y = (value: number) => pad.top + plotH - (value / yMax) * plotH

  const path = (pts: readonly Point[]) => {
    let d = ""
    let prevYear: number | null = null
    for (const p of pts) {
      // Break the line across missing years rather than drawing through a gap.
      d += `${prevYear !== null && p.year - prevYear === 1 ? "L" : "M"}${x(p.year).toFixed(1)},${y(p.value).toFixed(1)}`
      prevYear = p.year
    }
    return d
  }

  const yTicks = Array.from({ length: 5 }, (_, i) => (yMax / 4) * i)
  const xStep = compact ? 10 : 5
  const xTicks: number[] = []
  for (let yr = Math.ceil(minYear / xStep) * xStep; yr <= maxYear; yr += xStep) xTicks.push(yr)

  const ends = lines.map((line) => line.points.at(-1))
  const labelYs = spreadLabels(ends.map((p) => (p ? y(p.value) : 0)))

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left) / rect.width
    setHoverYear(Math.round(minYear + ratio * (maxYear - minYear)))
  }

  const hoverRows =
    hoverYear === null
      ? []
      : lines
          .map((line) => ({ line, point: line.points.find((p) => p.year === hoverYear) }))
          .filter((row): row is { line: Line; point: Point } => row.point !== undefined)
          .sort((a, b) => b.point.value - a.point.value)
  const tooltipLeft = hoverYear === null ? 0 : x(hoverYear)
  const flip = tooltipLeft > width - 220

  return (
    <div ref={wrapRef} className="relative">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`${meta(indicator).label} over time for ${lines.map((l) => l.label).join(", ")}`}
        className="block"
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={pad.left + plotW}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--grid)"
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-[var(--muted)] font-mono text-[11px]"
            >
              {formatValue(indicator, tick)}
            </text>
          </g>
        ))}
        {xTicks.map((yr) => (
          <text
            key={yr}
            x={x(yr)}
            y={HEIGHT - 8}
            textAnchor="middle"
            className="fill-[var(--muted)] font-mono text-[11px]"
          >
            {yr}
          </text>
        ))}

        {lines.map((line) => (
          <path
            key={line.id}
            d={path(line.points)}
            fill="none"
            stroke={line.color}
            strokeWidth={line.reference ? 1.5 : 2}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={line.reference ? 0.9 : 1}
          />
        ))}

        {!compact &&
          lines.map((line, i) => {
            const end = ends[i]
            if (!end) return null
            return (
              <g key={line.id}>
                <circle
                  cx={x(end.year)}
                  cy={y(end.value)}
                  r={4}
                  fill={line.color}
                  stroke="var(--surface)"
                  strokeWidth={2}
                />
                <text
                  x={x(end.year) + 10}
                  y={labelYs[i]}
                  dy="0.32em"
                  className="fill-[var(--text)] text-[12px]"
                >
                  {line.label}
                </text>
              </g>
            )
          })}

        {hoverYear !== null && (
          <g pointerEvents="none">
            <line
              x1={x(hoverYear)}
              x2={x(hoverYear)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="var(--muted)"
              strokeWidth={1}
            />
            {hoverRows.map(({ line, point }) => (
              <circle
                key={line.id}
                cx={x(point.year)}
                cy={y(point.value)}
                r={4.5}
                fill={line.color}
                stroke="var(--surface)"
                strokeWidth={2}
              />
            ))}
          </g>
        )}

        <rect
          x={pad.left}
          y={pad.top}
          width={plotW}
          height={plotH}
          fill="transparent"
          onPointerMove={onMove}
          onPointerLeave={() => setHoverYear(null)}
        />
      </svg>

      {hoverYear !== null && hoverRows.length > 0 && (
        <div
          className="pointer-events-none absolute top-3 z-10 min-w-48 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[13px] shadow-xl"
          style={flip ? { right: width - tooltipLeft + 12 } : { left: tooltipLeft + 12 }}
        >
          <p className="mb-1 font-mono text-[12px] text-[var(--muted)]">{hoverYear}</p>
          {hoverRows.map(({ line, point }) => (
            <p key={line.id} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: line.color }} />
                {line.label}
              </span>
              <span className="font-mono tabular-nums">{formatValue(indicator, point.value)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
