import { formatRange } from "@/lib/format"

export function describeBooking(tool: {
  available: boolean
  booked: { startDate: string; endDate: string }[]
}) {
  const next = tool.booked.at(0)
  if (!next) return "None"
  // An overdue loan has no known end, so only its start is shown.
  return tool.available
    ? formatRange(next.startDate, next.endDate)
    : `Out since ${formatRange(next.startDate, next.startDate)}`
}
