import { cn } from "cn"

import { monthAndDay } from "@/lib/format"

/** A calendar page. Loans revolve around dates, so they lead with them. */
export function DateLeaf({
  date,
  label,
  className,
}: {
  date: string
  label: string
  className?: string
}) {
  const { month, day } = monthAndDay(date)
  return (
    <div
      className={cn(
        "flex w-12 shrink-0 flex-col items-center rounded-md py-1.5",
        className
      )}
    >
      <span className="sr-only">{label}</span>
      <time dateTime={date} className="flex flex-col items-center">
        <span className="text-xs">{month}</span>{" "}
        <span className="text-xl leading-tight font-semibold tabular-nums">
          {day}
        </span>
      </time>
    </div>
  )
}
