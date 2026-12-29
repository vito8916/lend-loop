import { ConvexError } from "convex/values"

export const MAX_LOAN_DAYS = 60
const DAY_MS = 24 * 60 * 60 * 1000

export function today() {
  return new Date(Date.now()).toISOString().slice(0, 10)
}

export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function assertValidRange(startDate: string, endDate: string) {
  if (!isCalendarDate(startDate) || !isCalendarDate(endDate)) {
    throw new ConvexError("Please choose valid dates.")
  }
  if (startDate < today()) {
    throw new ConvexError("The start date can't be in the past.")
  }
  if (endDate < startDate) {
    throw new ConvexError("The end date must be on or after the start date.")
  }
  const days = (Date.parse(endDate) - Date.parse(startDate)) / DAY_MS + 1
  if (days > MAX_LOAN_DAYS) {
    throw new ConvexError(`Loans can last at most ${MAX_LOAN_DAYS} days.`)
  }
}

type Range = { startDate: string; endDate: string }

/** Last day an approved loan blocks its tool: an overdue tool is still out today. */
export function blockedUntil(loan: Range) {
  const now = today()
  return loan.endDate < now ? now : loan.endDate
}

export function blocksRange(loan: Range, range: Range) {
  return (
    loan.startDate <= range.endDate && range.startDate <= blockedUntil(loan)
  )
}
