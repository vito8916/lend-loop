import { ConvexError } from "convex/values"

import type { Doc, Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"

// The browser re-encodes every photo as a small JPEG before uploading it.
const IMAGE_TYPE = "image/jpeg"
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

export async function isImageInUse(
  ctx: QueryCtx | MutationCtx,
  imageId: Id<"_storage">
) {
  const tool = await ctx.db
    .query("tools")
    .withIndex("by_image", (q) => q.eq("imageId", imageId))
    .first()
  return tool !== null
}

/** Uploads go straight to storage, so check the stored file before using it. */
export async function assertUsableImage(
  ctx: MutationCtx,
  imageId: Id<"_storage">
) {
  const file = await ctx.db.system.get(imageId)
  if (!file || (await isImageInUse(ctx, imageId))) {
    throw new ConvexError("That photo is no longer available. Try again.")
  }
  if (file.contentType !== IMAGE_TYPE || file.size > MAX_IMAGE_BYTES) {
    throw new ConvexError("Photos must be JPEG files of 2 MB or less.")
  }
}

export function imageUrl(ctx: QueryCtx, tool: Doc<"tools">) {
  return tool.imageId ? ctx.storage.getUrl(tool.imageId) : null
}
