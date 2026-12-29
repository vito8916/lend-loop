const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
const monthFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
})
const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

const UNITS = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const

export function formatRange(startDate: string, endDate: string) {
  return dateFormat.formatRange(new Date(startDate), new Date(endDate))
}

export function monthAndDay(date: string) {
  return {
    month: monthFormat.format(new Date(date)),
    day: Number(date.slice(8)),
  }
}

export function timeAgo(timestamp: number) {
  const elapsed = timestamp - Date.now()
  for (const [unit, ms] of UNITS) {
    if (Math.abs(elapsed) >= ms) {
      return relativeFormat.format(Math.round(elapsed / ms), unit)
    }
  }
  return "just now"
}

/** Today as a UTC calendar day, matching how the backend compares dates. */
export function utcToday() {
  return new Date().toISOString().slice(0, 10)
}
