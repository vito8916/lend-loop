"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

/** `undefined` keeps the current photo, `null` removes it. */
export type PhotoChange = File | null | undefined

export function PhotoField({
  currentUrl,
  onChange,
}: {
  currentUrl: string | null
  onChange: (change: PhotoChange) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState(currentUrl)

  useEffect(() => {
    if (!preview?.startsWith("blob:")) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  return (
    <Field>
      <FieldLabel htmlFor="photo">Photo (optional)</FieldLabel>
      {preview && (
        <div className="relative aspect-video overflow-hidden rounded-md border">
          <Image
            src={preview}
            alt="Preview of the photo"
            fill
            unoptimized
            className="object-cover"
          />
        </div>
      )}
      <div className="flex gap-2">
        <Input
          ref={input}
          id="photo"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            setPreview(file ? URL.createObjectURL(file) : currentUrl)
            onChange(file)
          }}
        />
        {preview && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (input.current) input.current.value = ""
              setPreview(null)
              onChange(null)
            }}
          >
            Remove
          </Button>
        )}
      </div>
      <FieldDescription>
        Only signed-in neighbors see it. Location data is removed.
      </FieldDescription>
    </Field>
  )
}
