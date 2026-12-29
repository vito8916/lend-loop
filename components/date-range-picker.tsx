"use client"

import { useRef, useState } from "react"
import { format, parseISO } from "date-fns"
import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatRange } from "@/lib/format"

/** Calendar days as yyyy-mm-dd. An empty string means not chosen yet. */
export type DayRange = { startDate: string; endDate: string }

// The calendar works with local Date objects, so days are converted in local
// time. Going through UTC would shift them by one in some time zones.
const toDate = (day: string) => (day ? parseISO(day) : undefined)
const toDay = (date?: Date) => (date ? format(date, "yyyy-MM-dd") : "")

export function DateRangePicker({
  value,
  onChange,
  today,
  unavailable,
  maxDays,
  ...trigger
}: {
  value: DayRange
  onChange: (value: DayRange) => void
  /** First day that can be chosen. */
  today: string
  unavailable: DayRange[]
  maxDays: number
} & Pick<
  React.ComponentProps<typeof Button>,
  "id" | "ref" | "onBlur" | "aria-invalid" | "aria-describedby"
>) {
  const [open, setOpen] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()
  const { startDate, endDate } = value
  const booked = unavailable.map((range) => ({
    from: parseISO(range.startDate),
    to: parseISO(range.endDate),
  }))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            {...trigger}
            variant="outline"
            data-empty={!startDate}
            className="w-full justify-start font-normal data-[empty=true]:text-muted-foreground"
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        {!startDate
          ? "Choose dates"
          : endDate
            ? formatRange(startDate, endDate)
            : `${formatRange(startDate, startDate)} – choose the last day`}
      </PopoverTrigger>
      <PopoverContent
        ref={content}
        // Start on a day, not on the month arrows.
        initialFocus={() =>
          content.current?.querySelector<HTMLElement>("td button[tabindex='0']")
        }
        className="w-auto p-0"
        align="start"
      >
        <Calendar
          mode="range"
          showOutsideDays={false}
          numberOfMonths={isMobile ? 1 : 2}
          today={parseISO(today)}
          defaultMonth={parseISO(startDate || today)}
          startMonth={parseISO(today)}
          disabled={[{ before: parseISO(today) }, ...booked]}
          modifiers={{ booked }}
          modifiersClassNames={{ booked: "line-through" }}
          // An outline, because the default fill looks like a selected day.
          classNames={{
            today: "rounded-(--cell-radius) ring-1 ring-border ring-inset",
          }}
          // A range can't span booked days, and a new click starts over.
          excludeDisabled
          resetOnSelect
          // The calendar counts nights, so one less than the days.
          max={maxDays - 1}
          selected={{ from: toDate(startDate), to: toDate(endDate) }}
          onSelect={(range) => {
            onChange({
              startDate: toDay(range?.from),
              endDate: toDay(range?.to),
            })
            if (range?.from && range.to) setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
