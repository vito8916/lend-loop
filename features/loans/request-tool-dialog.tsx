"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "convex/react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { DateRangePicker } from "@/components/date-range-picker"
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
import { toast } from "@/components/ui/toast"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { MAX_LOAN_DAYS } from "@/convex/lib/dates"
import type { Category } from "@/features/tools/labels"
import { ToolPhoto } from "@/features/tools/tool-photo"
import { errorMessage } from "@/hooks/use-action"
import { useTransientState } from "@/hooks/use-transient-state"
import { formatRange, utcToday } from "@/lib/format"

type RequestableTool = {
  id: Id<"tools">
  name: string
  category: Category
  description: string
  imageUrl: string | null
  booked: { startDate: string; endDate: string }[]
}

/** Quick feedback in the form. The backend checks the dates and conflicts. */
const requestSchema = z.object({
  dates: z
    .object({ startDate: z.string(), endDate: z.string() })
    .refine(({ startDate, endDate }) => startDate && endDate, {
      message: "Choose the first and last day.",
    }),
})

type RequestValues = z.infer<typeof requestSchema>

export function RequestToolDialog({ tool }: { tool: RequestableTool }) {
  const [open, setOpen] = useTransientState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
        {tool.imageUrl && (
          <ToolPhoto tool={tool} className="aspect-video rounded-md" />
        )}
        <p className="wrap-break-word">{tool.description}</p>
        {/* Unmounts on close, so every opening starts from a fresh form. */}
        <RequestForm tool={tool} onSent={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function RequestForm({
  tool,
  onSent,
}: {
  tool: RequestableTool
  onSent: () => void
}) {
  const request = useMutation(api.loans.request)
  const form = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { dates: { startDate: "", endDate: "" } },
  })
  const { errors, isSubmitting } = form.formState

  async function send({ dates }: RequestValues) {
    try {
      await request({ toolId: tool.id, ...dates })
      toast.add({ type: "success", title: "Request sent" })
      onSent()
    } catch (cause) {
      form.setError("root", { message: errorMessage(cause) })
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(send)}
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <Controller
          name="dates"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Dates</FieldLabel>
              <DateRangePicker
                ref={field.ref}
                id={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                today={utcToday()}
                unavailable={tool.booked}
                maxDays={MAX_LOAN_DAYS}
                aria-invalid={fieldState.invalid}
                aria-describedby={`${field.name}-hint`}
              />
              <FieldDescription id={`${field.name}-hint`}>
                Pick the first and last day. For a single day, pick it twice.
                {tool.booked.length > 0 &&
                  ` Already booked: ${tool.booked
                    .map((range) => formatRange(range.startDate, range.endDate))
                    .join(", ")}.`}
              </FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <FieldError errors={[errors.root]} />
      </FieldGroup>
      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          Send request
        </Button>
      </DialogFooter>
    </form>
  )
}
