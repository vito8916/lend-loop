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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type Category,
  type Condition,
} from "@/features/tools/labels"
import { PhotoField, type PhotoChange } from "@/features/tools/photo-field"
import { uploadPhoto } from "@/features/tools/upload-photo"
import { useAction } from "@/hooks/use-action"

type EditableTool = {
  id: Id<"tools">
  name: string
  category: Category
  condition: Condition
  description: string
  imageUrl: string | null
}

/** Creates a listing, or edits `tool` when one is given. */
export function ToolFormDialog({ tool }: { tool?: EditableTool }) {
  const [open, setOpen] = useState(false)
  const { pending, error, run, clearError } = useAction({
    inlineErrors: true,
  })
  const create = useMutation(api.tools.create)
  const update = useMutation(api.tools.update)
  const generateUploadUrl = useMutation(api.tools.generateUploadUrl)
  const [photo, setPhoto] = useState<PhotoChange>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    // The backend validates every field again.
    const fields = {
      name: String(form.get("name")),
      category: form.get("category") as Category,
      condition: form.get("condition") as Condition,
      description: String(form.get("description")),
    }
    const saved = await run(
      async () => {
        const imageId = photo && (await uploadPhoto(photo, generateUploadUrl))
        return tool
          ? update({ toolId: tool.id, ...fields, imageId })
          : create({ ...fields, imageId: imageId ?? undefined })
      },
      tool ? "Listing updated" : "Tool listed"
    )
    if (saved) {
      setOpen(false)
      setPhoto(undefined)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setPhoto(undefined)
        clearError()
      }}
    >
      <DialogTrigger
        render={<Button {...(tool && { variant: "outline", size: "sm" })} />}
      >
        {tool ? "Edit" : "List a tool"}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tool ? "Edit listing" : "List a tool"}</DialogTitle>
          <DialogDescription>
            Only the name and category are visible to people who aren’t signed
            in.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="off"
                required
                maxLength={80}
                defaultValue={tool?.name}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="category">Category</FieldLabel>
              <NativeSelect
                id="category"
                name="category"
                className="w-full"
                defaultValue={tool?.category}
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="condition">Condition</FieldLabel>
              <NativeSelect
                id="condition"
                name="condition"
                className="w-full"
                defaultValue={tool?.condition ?? "good"}
              >
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Short description</FieldLabel>
              <Textarea
                id="description"
                name="description"
                required
                maxLength={500}
                defaultValue={tool?.description}
              />
            </Field>
            <PhotoField
              currentUrl={tool?.imageUrl ?? null}
              onChange={(change) => {
                setPhoto(change)
                clearError()
              }}
            />
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {tool ? "Save changes" : "List tool"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
