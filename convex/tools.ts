import { ConvexError, v } from "convex/values"

import type { Doc, Id } from "./_generated/dataModel"
import {
  internalMutation,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server"
import { hasPermission, requireUser } from "./lib/access"
import { blockedUntil, today } from "./lib/dates"
import { assertUsableImage, isImageInUse } from "./lib/images"
import { changeLoanStatus } from "./lib/loanStatus"
import { categoryValidator, conditionValidator } from "./schema"

const PAGE_LIMIT = 200
const UNUSED_IMAGE_AGE_MS = 24 * 60 * 60 * 1000

const toolFields = {
  name: v.string(),
  category: categoryValidator,
  condition: conditionValidator,
  description: v.string(),
}

function cleanText(label: string, value: string, max: number) {
  const text = value.trim()
  if (!text) throw new ConvexError(`${label} is required.`)
  if (text.length > max) {
    throw new ConvexError(`${label} must be ${max} characters or fewer.`)
  }
  return text
}

function cleanTool<T extends { name: string; description: string }>(tool: T) {
  return {
    ...tool,
    name: cleanText("Name", tool.name, 80),
    description: cleanText("Description", tool.description, 500),
  }
}

async function bookings(ctx: QueryCtx, toolId: Id<"tools">) {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_tool_status", (q) =>
      q.eq("toolId", toolId).eq("status", "approved")
    )
    .collect()
  const now = today()
  return {
    available: !approved.some((loan) => loan.startDate <= now),
    // Dates only: who booked the tool is nobody else's business.
    booked: approved
      .map((loan) => ({
        startDate: loan.startDate,
        endDate: blockedUntil(loan),
      }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
  }
}

function imageUrl(ctx: QueryCtx, tool: Doc<"tools">) {
  return tool.imageId ? ctx.storage.getUrl(tool.imageId) : null
}

async function requireOwnTool(
  ctx: QueryCtx,
  user: Doc<"users">,
  toolId: Id<"tools">
) {
  const tool = await ctx.db.get(toolId)
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!tool || tool.removed || tool.ownerId !== user._id) {
    throw new ConvexError("Listing not found.")
  }
  return tool
}

/** The only unauthenticated query. It returns names and categories, nothing else. */
export const listPublic = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category: categoryValidator })),
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removed", (q) => q.eq("removed", false))
      .order("desc")
      .take(PAGE_LIMIT)
    const withStatus = await Promise.all(
      tools.map(async (tool) => ({
        tool,
        available: (await bookings(ctx, tool._id)).available,
      }))
    )
    return withStatus
      .filter(({ available }) => available)
      .map(({ tool }) => ({ name: tool.name, category: tool.category }))
  },
})

export const list = query({
  args: { category: v.optional(categoryValidator) },
  handler: async (ctx, { category }) => {
    const user = await requireUser(ctx)
    const tools = await (
      category
        ? ctx.db
            .query("tools")
            .withIndex("by_removed_category", (q) =>
              q.eq("removed", false).eq("category", category)
            )
        : ctx.db
            .query("tools")
            .withIndex("by_removed", (q) => q.eq("removed", false))
    )
      .order("desc")
      .take(PAGE_LIMIT)
    return Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId)
        return {
          id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          imageUrl: await imageUrl(ctx, tool),
          ownerName: owner?.name ?? "Neighbor",
          trustedLender: owner?.trustedLender ?? false,
          isMine: tool.ownerId === user._id,
          ...(await bookings(ctx, tool._id)),
        }
      })
    )
  },
})

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner_removed", (q) =>
        q.eq("ownerId", user._id).eq("removed", false)
      )
      .order("desc")
      .take(PAGE_LIMIT)
    return Promise.all(
      tools.map(async (tool) => ({
        id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        imageUrl: await imageUrl(ctx, tool),
        ...(await bookings(ctx, tool._id)),
      }))
    )
  },
})

export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    await requireUser(ctx)
    return ctx.storage.generateUploadUrl()
  },
})

export const create = mutation({
  args: { ...toolFields, imageId: v.optional(v.id("_storage")) },
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx)
    if (args.imageId) await assertUsableImage(ctx, args.imageId)
    return ctx.db.insert("tools", {
      ...cleanTool(args),
      ownerId: user._id,
      removed: false,
    })
  },
})

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    ...toolFields,
    // Leave out to keep the current photo, or pass null to remove it.
    imageId: v.optional(v.union(v.id("_storage"), v.null())),
  },
  returns: v.null(),
  handler: async (ctx, { toolId, imageId, ...fields }) => {
    const user = await requireUser(ctx)
    const tool = await requireOwnTool(ctx, user, toolId)
    await ctx.db.patch(toolId, cleanTool(fields))
    if (imageId !== undefined) {
      if (imageId) await assertUsableImage(ctx, imageId)
      await ctx.db.patch(toolId, { imageId: imageId ?? undefined })
      if (tool.imageId) await ctx.storage.delete(tool.imageId)
    }
    return null
  },
})

/** Owners remove their own listings; admins can remove any listing. */
export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    const user = await requireUser(ctx)
    const isModerator = hasPermission(user, "listings:removeAny")
    const tool = isModerator
      ? await ctx.db.get(toolId)
      : await requireOwnTool(ctx, user, toolId)
    if (!tool || tool.removed) throw new ConvexError("Listing not found.")
    if (!isModerator) {
      const open = await ctx.db
        .query("loans")
        .withIndex("by_tool_status", (q) =>
          q.eq("toolId", toolId).eq("status", "approved")
        )
        .first()
      if (open) {
        throw new ConvexError(
          "This tool has an approved loan. Mark it returned first."
        )
      }
    }
    const pending = await ctx.db
      .query("loans")
      .withIndex("by_tool_status", (q) =>
        q.eq("toolId", toolId).eq("status", "requested")
      )
      .collect()
    for (const loan of pending) await changeLoanStatus(ctx, loan, "declined")
    await ctx.db.patch(toolId, { removed: true, imageId: undefined })
    if (tool.imageId) await ctx.storage.delete(tool.imageId)
    return null
  },
})

/** Photos that were uploaded but never saved with a listing. */
export const deleteUnusedImages = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) =>
        q.lt("_creationTime", Date.now() - UNUSED_IMAGE_AGE_MS)
      )
      .collect()
    for (const file of old) {
      if (!(await isImageInUse(ctx, file._id))) {
        await ctx.storage.delete(file._id)
      }
    }
    return null
  },
})
