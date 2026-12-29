"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "convex/react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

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
import { toast } from "@/components/ui/toast"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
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
const requestSchema = z
  .object({
    startDate: z.iso
      .date("Choose the first day.")
      .refine((date) => date >= utcToday(), "Choose today or a later day."),
    endDate: z.iso.date("Choose the last day."),
  })
  .refine(({ startDate, endDate }) => endDate >= startDate, {
    path: ["endDate"],
    message: "The last day can’t be before the first day.",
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
    defaultValues: { startDate: "", endDate: "" },
  })
  const { errors, isSubmitting } = form.formState
  const startDate = useWatch({ control: form.control, name: "startDate" })
  const today = utcToday()

  async function send(dates: RequestValues) {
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
          name="startDate"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>First day</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="date"
                min={today}
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="endDate"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Last day</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="date"
                min={startDate || today}
                aria-invalid={fieldState.invalid}
              />
              {tool.booked.length > 0 && (
                <FieldDescription>
                  Already booked:{" "}
                  {tool.booked
                    .map((range) => formatRange(range.startDate, range.endDate))
                    .join(", ")}
                </FieldDescription>
              )}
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
