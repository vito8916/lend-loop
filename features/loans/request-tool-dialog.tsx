"use client"

import { useState, type FormEvent } from "react"
import { useMutation } from "convex/react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useAction } from "@/hooks/use-action"
import { formatRange, utcToday } from "@/lib/format"

type RequestableTool = {
  id: Id<"tools">
  name: string
  booked: { startDate: string; endDate: string }[]
}

export function RequestToolDialog({ tool }: { tool: RequestableTool }) {
  const [open, setOpen] = useState(false)
  const [startDate, setStartDate] = useState("")
  const { pending, error, run, clearError } = useAction({
    inlineErrors: true,
  })
  const request = useMutation(api.loans.request)
  const today = utcToday()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const endDate = String(new FormData(event.currentTarget).get("endDate"))
    const sent = await run(
      () => request({ toolId: tool.id, startDate, endDate }),
      "Request sent"
    )
    if (sent) setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        clearError()
      }}
    >
      <DialogTrigger render={<Button size="sm" />}>
        Request to borrow
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Borrow “{tool.name}”</DialogTitle>
          <DialogDescription>
            The owner will be notified and can approve or decline.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="startDate">First day</FieldLabel>
              <Input
                id="startDate"
                type="date"
                required
                min={today}
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="endDate">Last day</FieldLabel>
              <Input
                id="endDate"
                name="endDate"
                type="date"
                required
                min={startDate || today}
              />
              {tool.booked.length > 0 && (
                <FieldDescription>
                  Already booked:{" "}
                  {tool.booked
                    .map((range) => formatRange(range.startDate, range.endDate))
                    .join(", ")}
                </FieldDescription>
              )}
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
