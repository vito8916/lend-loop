import { ConvexError, v } from "convex/values"

import type { Doc, Id } from "./_generated/dataModel"
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server"
import { requirePermission, requireUser } from "./lib/access"
import { assertValidRange, blocksRange, today } from "./lib/dates"
import { imageUrl } from "./lib/images"
import { changeLoanStatus, queueNotification } from "./lib/loanStatus"

const PAGE_LIMIT = 200

async function assertNoConflict(
  ctx: MutationCtx,
  toolId: Id<"tools">,
  range: { startDate: string; endDate: string }
) {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_tool_status", (q) =>
      q.eq("toolId", toolId).eq("status", "approved")
    )
    .collect()
  if (approved.some((loan) => blocksRange(loan, range))) {
    throw new ConvexError("This tool is already booked for those dates.")
  }
}

async function requireLoanAsLender(ctx: MutationCtx, loanId: Id<"loans">) {
  const user = await requireUser(ctx)
  const loan = await ctx.db.get(loanId)
  if (!loan || loan.lenderId !== user._id) {
    throw new ConvexError("Request not found.")
  }
  return loan
}

async function present(ctx: QueryCtx, loan: Doc<"loans">) {
  const [tool, lender, borrower, activity] = await Promise.all([
    ctx.db.get(loan.toolId),
    ctx.db.get(loan.lenderId),
    ctx.db.get(loan.borrowerId),
    ctx.db
      .query("automationEvents")
      .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
      .order("desc")
      .take(5),
  ])
  return {
    id: loan._id,
    toolName: tool?.name ?? "Removed tool",
    toolCategory: tool?.category ?? "other",
    toolImageUrl: tool ? await imageUrl(ctx, tool) : null,
    lenderName: lender?.name ?? "Neighbor",
    borrowerName: borrower?.name ?? "Neighbor",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    overdue: loan.status === "approved" && loan.endDate < today(),
    // Error details stay on the admin page.
    activity: activity.map((event) => ({
      id: event._id,
      kind: event.kind,
      loanStatus: event.loanStatus,
      status: event.status,
      at: event.updatedAt,
    })),
  }
}

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(PAGE_LIMIT)
    return Promise.all(loans.map((loan) => present(ctx, loan)))
  },
})

export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .take(PAGE_LIMIT)
    return Promise.all(loans.map((loan) => present(ctx, loan)))
  },
})

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requirePermission(ctx, "loans:viewAll")
    const loans = await ctx.db.query("loans").order("desc").take(PAGE_LIMIT)
    return Promise.all(loans.map((loan) => present(ctx, loan)))
  },
})

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  returns: v.id("loans"),
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const user = await requireUser(ctx)
    const tool = await ctx.db.get(toolId)
    if (!tool || tool.removed) throw new ConvexError("Listing not found.")
    if (tool.ownerId === user._id) {
      throw new ConvexError("You can't borrow your own tool.")
    }
    assertValidRange(startDate, endDate)
    await assertNoConflict(ctx, toolId, { startDate, endDate })
    const pending = await ctx.db
      .query("loans")
      .withIndex("by_tool_status", (q) =>
        q.eq("toolId", toolId).eq("status", "requested")
      )
      .collect()
    if (pending.some((loan) => loan.borrowerId === user._id)) {
      throw new ConvexError("You already have a pending request for this tool.")
    }
    const loanId = await ctx.db.insert("loans", {
      toolId,
      lenderId: tool.ownerId,
      borrowerId: user._id,
      startDate,
      endDate,
      status: "requested",
    })
    await queueNotification(ctx, loanId, "requested")
    return loanId
  },
})

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const loan = await requireLoanAsLender(ctx, loanId)
    if (loan.status === "requested") {
      if (loan.endDate < today()) {
        throw new ConvexError("These dates have already passed.")
      }
      await assertNoConflict(ctx, loan.toolId, loan)
    }
    await changeLoanStatus(ctx, loan, "approved")
    return null
  },
})

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const loan = await requireLoanAsLender(ctx, loanId)
    await changeLoanStatus(ctx, loan, "declined")
    return null
  },
})

/** Only the lender can confirm that the tool came back. */
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const loan = await requireLoanAsLender(ctx, loanId)
    if (loan.status === "approved" && loan.startDate > today()) {
      throw new ConvexError("This loan hasn't started yet. Cancel it instead.")
    }
    await changeLoanStatus(ctx, loan, "returned")
    return null
  },
})

/** Either side can back out of an approved loan until it starts. */
export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx)
    const loan = await ctx.db.get(loanId)
    const isLender = loan?.lenderId === user._id
    if (!loan || (!isLender && loan.borrowerId !== user._id)) {
      throw new ConvexError("Request not found.")
    }
    if (isLender && loan.status === "requested") {
      throw new ConvexError("Decline this request instead.")
    }
    if (loan.status === "approved" && loan.startDate <= today()) {
      throw new ConvexError("This loan has already started.")
    }
    await changeLoanStatus(ctx, loan, "cancelled")
    // The notification goes to the other side, and says who cancelled.
    await ctx.db.patch(loanId, {
      cancelledBy: isLender ? "lender" : "borrower",
    })
    return null
  },
})
