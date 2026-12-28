import { ConvexError } from "convex/values"

import { internal } from "../_generated/api"
import type { Doc, Id } from "../_generated/dataModel"
import type { MutationCtx } from "../_generated/server"

type LoanStatus = Doc<"loans">["status"]

const TRANSITIONS: Record<LoanStatus, readonly LoanStatus[]> = {
  requested: ["approved", "declined", "cancelled"],
  approved: ["returned", "cancelled"],
  declined: [],
  cancelled: [],
  returned: [],
}

/**
 * Saves the notification in the same transaction as the loan change, then
 * schedules delivery. A crash can delay a notification but never lose it.
 */
export async function queueNotification(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  loanStatus: LoanStatus
) {
  const eventId = await ctx.db.insert("automationEvents", {
    // A loan enters each status at most once, so this key is unique.
    key: `loan:${loanId}:${loanStatus}`,
    loanId,
    kind: "loan_status",
    loanStatus,
    status: "pending",
    attempts: 0,
    updatedAt: Date.now(),
  })
  await ctx.scheduler.runAfter(0, internal.automation.deliver, { eventId })
}

export async function changeLoanStatus(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  next: LoanStatus
) {
  if (!TRANSITIONS[loan.status].includes(next)) {
    throw new ConvexError(`This loan is already ${loan.status}.`)
  }
  await ctx.db.patch(loan._id, { status: next })
  await queueNotification(ctx, loan._id, next)
}
