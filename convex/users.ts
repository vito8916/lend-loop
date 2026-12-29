import { ConvexError, v } from "convex/values"

import { internalMutation, mutation, query } from "./_generated/server"
import { requirePermission, requireUser } from "./lib/access"
import { roleValidator } from "./schema"

/** Creates or refreshes the caller's profile from the verified Clerk token. */
export const ensureCurrent = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new ConvexError("Please sign in first.")
    // Clerk only sends the email if its session token is configured to. Stop
    // here, because without it every notification to this member would fail.
    if (!identity.email) {
      throw new ConvexError(
        "Your session has no email address. Add the email claim to the Clerk session token (see the README)."
      )
    }
    const profile = {
      name: identity.name || identity.givenName || "Neighbor",
      email: identity.email,
      pictureUrl: identity.pictureUrl,
    }
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique()
    if (!existing) {
      await ctx.db.insert("users", {
        tokenIdentifier: identity.tokenIdentifier,
        ...profile,
        role: "user",
        trustedLender: false,
      })
    } else if (
      existing.name !== profile.name ||
      existing.email !== profile.email ||
      existing.pictureUrl !== profile.pictureUrl
    ) {
      await ctx.db.patch(existing._id, profile)
    }
    return null
  },
})

export const current = query({
  args: {},
  handler: async (ctx) => {
    if (!(await ctx.auth.getUserIdentity())) return null
    const user = await requireUser(ctx).catch(() => null)
    return user && { name: user.name, role: user.role }
  },
})

/** Members and their trust status. Emails are left out on purpose. */
export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requirePermission(ctx, "lenders:trust")
    const users = await ctx.db.query("users").order("desc").take(200)
    return users.map((user) => ({
      id: user._id,
      name: user.name,
      pictureUrl: user.pictureUrl ?? null,
      role: user.role,
      trustedLender: user.trustedLender,
    }))
  },
})

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, trusted }) => {
    await requirePermission(ctx, "lenders:trust")
    if (!(await ctx.db.get(userId))) throw new ConvexError("Member not found.")
    await ctx.db.patch(userId, { trustedLender: trusted })
    return null
  },
})

/** Internal: roles can only be granted from the Convex CLI or dashboard, never by a client. */
export const setRole = internalMutation({
  args: { email: v.string(), role: roleValidator },
  returns: v.null(),
  handler: async (ctx, { email, role }) => {
    const matches = (await ctx.db.query("users").collect()).filter(
      (user) => user.email === email
    )
    if (matches.length !== 1) {
      throw new ConvexError(`Expected one user, found ${matches.length}.`)
    }
    await ctx.db.patch(matches[0]._id, { role })
    return null
  },
})
