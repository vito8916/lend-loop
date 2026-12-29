"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "convex/react"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type Category,
  type Condition,
} from "@/features/tools/labels"
import { PhotoField } from "@/features/tools/photo-field"
import { toolSchema, type ToolValues } from "@/features/tools/tool-schema"
import { uploadPhoto } from "@/features/tools/upload-photo"
import { errorMessage } from "@/hooks/use-action"
import { useIsMobile } from "@/hooks/use-mobile"
import { useTransientState } from "@/hooks/use-transient-state"

type EditableTool = {
  id: Id<"tools">
  name: string
  category: Category
  condition: Condition
  description: string
  imageUrl: string | null
}

/** Creates a listing, or edits `tool` when one is given. */
export function ToolFormDrawer({ tool }: { tool?: EditableTool }) {
  const [open, setOpen] = useTransientState(false)
  const isMobile = useIsMobile()
  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      swipeDirection={isMobile ? "down" : "right"}
      showSwipeHandle={isMobile}
    >
      <DrawerTrigger
        render={<Button {...(tool && { variant: "outline", size: "sm" })} />}
      >
        {tool ? "Edit" : "List a tool"}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{tool ? "Edit listing" : "List a tool"}</DrawerTitle>
          <DrawerDescription>
            Only the name and category are visible to people who aren’t signed
            in.
          </DrawerDescription>
        </DrawerHeader>
        {/* Unmounts on close, so every opening starts from a fresh form. */}
        <ToolForm tool={tool} onSaved={() => setOpen(false)} />
      </DrawerContent>
    </Drawer>
  )
}

function ToolForm({
  tool,
  onSaved,
}: {
  tool?: EditableTool
  onSaved: () => void
}) {
  const create = useMutation(api.tools.create)
  const update = useMutation(api.tools.update)
  const generateUploadUrl = useMutation(api.tools.generateUploadUrl)
  const form = useForm<ToolValues>({
    resolver: zodResolver(toolSchema),
    defaultValues: {
      name: tool?.name ?? "",
      category: tool?.category ?? "power_tools",
      condition: tool?.condition ?? "good",
      description: tool?.description ?? "",
    },
  })
  const { errors, isSubmitting } = form.formState

  async function save({ photo, ...fields }: ToolValues) {
    try {
      const imageId = photo && (await uploadPhoto(photo, generateUploadUrl))
      if (tool) await update({ toolId: tool.id, ...fields, imageId })
      else await create({ ...fields, imageId: imageId ?? undefined })
      toast.add({
        type: "success",
        title: tool ? "Listing updated" : "Tool listed",
      })
      onSaved()
    } catch (cause) {
      form.setError("root", { message: errorMessage(cause) })
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(save)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto p-4">
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Name</FieldLabel>
              <Input
                {...field}
                id={field.name}
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="category"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Category</FieldLabel>
              <NativeSelect
                {...field}
                id={field.name}
                className="w-full"
                aria-invalid={fieldState.invalid}
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="condition"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Condition</FieldLabel>
              <NativeSelect
                {...field}
                id={field.name}
                className="w-full"
                aria-invalid={fieldState.invalid}
              >
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Short description</FieldLabel>
              <Textarea
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="photo"
          control={form.control}
          render={({ field }) => (
            <PhotoField
              currentUrl={tool?.imageUrl ?? null}
              onChange={(change) => {
                field.onChange(change)
                form.clearErrors("root")
              }}
            />
          )}
        />
      </FieldGroup>
      <DrawerFooter className="border-t pt-4">
        {/* Outside the scroll area, so it is always in view. */}
        <FieldError errors={[errors.root]} />
        <Button type="submit" disabled={isSubmitting}>
          {tool ? "Save changes" : "List tool"}
        </Button>
        <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      </DrawerFooter>
    </form>
  )
}
