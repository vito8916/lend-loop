import { ConvexError } from "convex/values"

import type { Doc } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"

type Permission = "listings:removeAny" | "loans:viewAll" | "lenders:trust"

const ROLE_PERMISSIONS: Record<Doc<"users">["role"], readonly Permission[]> = {
  admin: ["listings:removeAny", "loans:viewAll", "lenders:trust"],
  user: [],
}

export function hasPermission(user: Doc<"users">, permission: Permission) {
  return ROLE_PERMISSIONS[user.role].includes(permission)
}

/** Resolves the actor from the verified token. Never accept a user id as an argument instead. */
export async function requireUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity()
  if (!identity) throw new ConvexError("Please sign in first.")
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier)
    )
    .unique()
  if (!user) throw new ConvexError("Your profile is not ready yet.")
  return user
}

export async function requirePermission(
  ctx: QueryCtx | MutationCtx,
  permission: Permission
) {
  const user = await requireUser(ctx)
  if (!hasPermission(user, permission)) {
    throw new ConvexError("You don't have permission to do that.")
  }
  return user
}
