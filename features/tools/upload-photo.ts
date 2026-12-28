import { ConvexError } from "convex/values"

import type { Id } from "@/convex/_generated/dataModel"

const MAX_EDGE = 1200

/**
 * Redraws the photo as a small JPEG. Besides saving bandwidth, this drops the
 * metadata, which on phone photos often includes where the photo was taken.
 */
async function toCleanJpeg(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ConvexError("We can’t read that photo. Try a JPEG or PNG.")
  })
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext("2d")!
  context.fillStyle = "white" // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))),
      "image/jpeg",
      0.85
    )
  )
}

export async function uploadPhoto(
  file: File,
  getUploadUrl: () => Promise<string>
) {
  const photo = await toCleanJpeg(file)
  const response = await fetch(await getUploadUrl(), {
    method: "POST",
    headers: { "content-type": photo.type },
    body: photo,
  })
  if (!response.ok) throw new Error("Upload failed")
  const { storageId } = (await response.json()) as {
    storageId: Id<"_storage">
  }
  return storageId
}
