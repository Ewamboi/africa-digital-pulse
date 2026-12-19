import {
  africaMedian,
  COUNTRY_CODES,
  countryName,
  latest,
  median,
  referenceYear,
  valueIn,
} from "./data"

export type Stat = { readonly value: string; readonly label: string }
export type Finding = { readonly title: string; readonly body: string }

const pct = (value: number) => `${Math.round(value)}%`

/** Headline numbers, computed from the data so they stay true after a refresh. */
export function headlineStats(): Stat[] {
  const internetYear = referenceYear("internet")
  const internetNow = africaMedian("internet").at(-1)?.value ?? Number.NaN
  const overHundred = COUNTRY_CODES.filter((iso) => (latest("mobile", iso)?.value ?? 0) >= 100)
  const powerNow = africaMedian("electricity").at(-1)?.value ?? Number.NaN
  return [
    { value: pct(internetNow), label: `median internet use across 54 countries (${internetYear})` },
    {
      value: String(overHundred.length),
      label: "countries with more mobile subscriptions than people",
    },
    {
      value: pct(powerNow),
      label: `median access to electricity (${referenceYear("electricity")})`,
    },
  ]
}

/** Plain-English findings. Each sentence is computed, never typed in by hand. */
export function findings(): Finding[] {
  const out: Finding[] = []

  // 1. How far internet use has come in ten years.
  const medians = africaMedian("internet")
  const end = medians.at(-1)
  const start = end && medians.find((point) => point.year === end.year - 10)
  if (end && start) {
    out.push({
      title:
        end.value >= start.value * 2
          ? "Internet use has more than doubled in a decade"
          : "Internet use keeps climbing",
      body: `The typical African country went from ${pct(start.value)} of people online in ${start.year} to ${pct(end.value)} in ${end.year}.`,
    })
  }

  // 2. The biggest climber over the same ten years.
  if (end) {
    const climbers = COUNTRY_CODES.flatMap((iso) => {
      const before = valueIn("internet", iso, end.year - 10)
      const after = valueIn("internet", iso, end.year)
      return before !== undefined && after !== undefined
        ? [{ iso, gain: after - before, after }]
        : []
    }).sort((a, b) => b.gain - a.gain)
    const top = climbers[0]
    if (top) {
      out.push({
        title: `${countryName(top.iso)} moved fastest`,
        body: `Internet use in ${countryName(top.iso)} rose by ${Math.round(top.gain)} percentage points between ${end.year - 10} and ${end.year}, reaching ${pct(top.after)}.`,
      })
    }
  }

  // 3. Phones arrived before the internet did.
  const phoneFirst = COUNTRY_CODES.filter((iso) => {
    const mobile = latest("mobile", iso)?.value
    const internet = latest("internet", iso)?.value
    return mobile !== undefined && internet !== undefined && mobile >= 80 && internet < 50
  })
  if (phoneFirst.length > 0) {
    out.push({
      title: "Phones came first, the internet is catching up",
      body: `In ${phoneFirst.length} countries there are at least 80 mobile subscriptions per 100 people, yet fewer than half of people use the internet. Connection is not the same as getting online.`,
    })
  }

  // 4. Power as a limit on getting online.
  const lowPower = COUNTRY_CODES.filter((iso) => (latest("electricity", iso)?.value ?? 100) < 50)
  if (lowPower.length > 0) {
    const lowPowerInternet = median(
      lowPower.flatMap((iso) => {
        const value = latest("internet", iso)?.value
        return value === undefined ? [] : [value]
      }),
    )
    out.push({
      title: "No power, fewer people online",
      body: `In the ${lowPower.length} countries where fewer than half of people have electricity, median internet use is ${pct(lowPowerInternet)}.`,
    })
  }

  return out
}
