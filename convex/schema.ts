import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export const roleValidator = v.union(v.literal("admin"), v.literal("user"))

export const categoryValidator = v.union(
  v.literal("power_tools"),
  v.literal("hand_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("cleaning"),
  v.literal("other")
)

export const conditionValidator = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("well_used")
)

export const loanStatusValidator = v.union(
  v.literal("requested"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned")
)

export const automationStatusValidator = v.union(
  v.literal("pending"), // saved, not yet accepted by n8n
  v.literal("accepted"), // n8n verified and accepted the webhook
  v.literal("sent"), // n8n reported the notification as sent (terminal)
  v.literal("failed")
)

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    pictureUrl: v.optional(v.string()),
    role: roleValidator,
    trustedLender: v.boolean(),
  }).index("by_token", ["tokenIdentifier"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: categoryValidator,
    condition: conditionValidator,
    description: v.string(),
    imageId: v.optional(v.id("_storage")),
    // Listings are soft-deleted so that loan history stays intact.
    removed: v.boolean(),
  })
    .index("by_removed", ["removed"])
    .index("by_image", ["imageId"])
    .index("by_removed_category", ["removed", "category"])
    .index("by_owner_removed", ["ownerId", "removed"]),

  // Dates are inclusive "YYYY-MM-DD" UTC calendar days, so they sort as text.
  loans: defineTable({
    toolId: v.id("tools"),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatusValidator,
    cancelledBy: v.optional(
      v.union(v.literal("lender"), v.literal("borrower"))
    ),
  })
    .index("by_tool_status", ["toolId", "status"])
    .index("by_lender", ["lenderId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_status_end", ["status", "endDate"]),

  // Outbox for loan notifications, and the activity log shown on each loan.
  // `key` is deterministic, which is what makes retries idempotent.
  automationEvents: defineTable({
    key: v.string(),
    loanId: v.id("loans"),
    kind: v.union(v.literal("loan_status"), v.literal("overdue_reminder")),
    loanStatus: v.optional(loanStatusValidator),
    status: automationStatusValidator,
    attempts: v.number(),
    error: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_loan", ["loanId"])
    .index("by_status", ["status"]),

  // Failed n8n runs, reported by the n8n error workflow.
  workflowErrors: defineTable({
    executionId: v.string(),
    workflow: v.string(),
    node: v.optional(v.string()),
    message: v.string(),
  }).index("by_execution", ["executionId"]),
})
