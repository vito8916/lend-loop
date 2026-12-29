import { v } from "convex/values"

import { internal } from "./_generated/api"
import {
  internalAction,
  internalMutation,
  internalQuery,
  query,
} from "./_generated/server"
import { requirePermission } from "./lib/access"
import { today } from "./lib/dates"
import { sign } from "./lib/signing"

const MAX_ATTEMPTS = 5
const BASE_RETRY_MS = 5_000
const REQUEST_TIMEOUT_MS = 10_000

const outcomeValidator = v.union(v.literal("sent"), v.literal("failed"))

/** Builds the webhook payload with only the fields the notification needs. */
export const getPayload = internalQuery({
  args: { eventId: v.id("automationEvents") },
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get(eventId)
    if (!event || event.status !== "pending" || !event.loanStatus) return null
    const loan = await ctx.db.get(event.loanId)
    if (!loan) return null
    // Whoever cancels already knows, so the other side is told. Otherwise the
    // lender hears about new requests, and the borrower about the rest.
    const cancelled = event.loanStatus === "cancelled"
    const notifyLender = cancelled
      ? loan.cancelledBy !== "lender"
      : event.loanStatus === "requested"
    const [tool, recipient] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(notifyLender ? loan.lenderId : loan.borrowerId),
    ])
    return {
      key: event.key,
      status: event.loanStatus,
      cancelledBy: cancelled ? loan.cancelledBy : undefined,
      toolName: tool?.name ?? "a tool",
      startDate: loan.startDate,
      endDate: loan.endDate,
      recipient: { name: recipient?.name, email: recipient?.email },
    }
  },
})

export const deliver = internalAction({
  args: { eventId: v.id("automationEvents") },
  returns: v.null(),
  handler: async (ctx, { eventId }) => {
    const payload = await ctx.runQuery(internal.automation.getPayload, {
      eventId,
    })
    if (!payload) return null

    let error: string | undefined
    let retryable = true
    const url = process.env.N8N_WEBHOOK_URL
    const secret = process.env.N8N_WEBHOOK_SECRET
    if (!url || !secret) {
      error = "n8n webhook is not configured"
    } else if (!payload.recipient.email) {
      error = "Recipient has no email address"
      retryable = false
    } else {
      try {
        const body = JSON.stringify(payload)
        const timestamp = Math.floor(Date.now() / 1000).toString()
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-lendloop-timestamp": timestamp,
            "x-lendloop-signature": await sign(secret, `${timestamp}.${body}`),
          },
          body,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        })
        if (!response.ok) error = `n8n responded with ${response.status}`
      } catch {
        error = "n8n could not be reached"
      }
    }
    await ctx.runMutation(internal.automation.recordDelivery, {
      eventId,
      error,
      retryable,
    })
    return null
  },
})

export const recordDelivery = internalMutation({
  args: {
    eventId: v.id("automationEvents"),
    error: v.optional(v.string()),
    retryable: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, { eventId, error, retryable }) => {
    const event = await ctx.db.get(eventId)
    // n8n may already have reported the final outcome; don't overwrite it.
    if (!event || event.status !== "pending") return null
    const attempts = event.attempts + 1
    const willRetry = !!error && retryable && attempts < MAX_ATTEMPTS
    await ctx.db.patch(eventId, {
      attempts,
      error,
      status: !error ? "accepted" : willRetry ? "pending" : "failed",
      updatedAt: Date.now(),
    })
    if (willRetry) {
      await ctx.scheduler.runAfter(
        BASE_RETRY_MS * 4 ** (attempts - 1),
        internal.automation.deliver,
        { eventId }
      )
    }
    return null
  },
})

/** n8n reports the outcome of a loan notification. Safe to repeat. */
export const recordOutcome = internalMutation({
  args: {
    key: v.string(),
    status: outcomeValidator,
    error: v.optional(v.string()),
  },
  returns: v.boolean(),
  handler: async (ctx, { key, status, error }) => {
    const event = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (!event || event.kind !== "loan_status") return false
    if (event.status !== "sent") {
      await ctx.db.patch(event._id, { status, error, updatedAt: Date.now() })
    }
    return true
  },
})

const reminderKey = (loanId: string, date: string) =>
  `overdue:${loanId}:${date}`

/** Overdue loans that have not had a reminder sent today. */
export const listOverdue = internalQuery({
  args: {},
  handler: async (ctx) => {
    const date = today()
    const overdue = await ctx.db
      .query("loans")
      .withIndex("by_status_end", (q) =>
        q.eq("status", "approved").lt("endDate", date)
      )
      .take(500)
    const reminders = await Promise.all(
      overdue.map(async (loan) => {
        const previous = await ctx.db
          .query("automationEvents")
          .withIndex("by_key", (q) => q.eq("key", reminderKey(loan._id, date)))
          .unique()
        if (previous?.status === "sent") return null
        const [tool, borrower] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
        ])
        return {
          loanId: loan._id,
          reminderDate: date,
          toolName: tool?.name ?? "a tool",
          endDate: loan.endDate,
          recipient: { name: borrower?.name, email: borrower?.email },
        }
      })
    )
    return reminders.filter((reminder) => reminder !== null)
  },
})

/** One record per loan per day, however often n8n retries the write-back. */
export const recordReminder = internalMutation({
  args: {
    loanId: v.string(),
    reminderDate: v.string(),
    status: outcomeValidator,
    error: v.optional(v.string()),
  },
  returns: v.boolean(),
  handler: async (ctx, { loanId: rawId, reminderDate, status, error }) => {
    const loanId = ctx.db.normalizeId("loans", rawId)
    if (!loanId || !(await ctx.db.get(loanId))) return false
    const key = reminderKey(loanId, reminderDate)
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (existing?.status === "sent") return true
    const fields = { status, error, updatedAt: Date.now() }
    if (existing) {
      await ctx.db.patch(existing._id, {
        ...fields,
        attempts: existing.attempts + 1,
      })
    } else {
      await ctx.db.insert("automationEvents", {
        key,
        loanId,
        kind: "overdue_reminder",
        attempts: 1,
        ...fields,
      })
    }
    return true
  },
})

export const recordWorkflowError = internalMutation({
  args: {
    executionId: v.string(),
    workflow: v.string(),
    node: v.optional(v.string()),
    message: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("workflowErrors")
      .withIndex("by_execution", (q) => q.eq("executionId", args.executionId))
      .unique()
    if (!existing) await ctx.db.insert("workflowErrors", args)
    return null
  },
})

/** Everything that went wrong, for the admin page. */
export const listFailures = query({
  args: {},
  handler: async (ctx) => {
    await requirePermission(ctx, "loans:viewAll")
    const [events, runs] = await Promise.all([
      ctx.db
        .query("automationEvents")
        .withIndex("by_status", (q) => q.eq("status", "failed"))
        .order("desc")
        .take(50),
      ctx.db.query("workflowErrors").order("desc").take(50),
    ])
    return [
      ...events.map((event) => ({
        id: event._id as string,
        source:
          event.kind === "overdue_reminder"
            ? "Overdue reminder"
            : "Loan notification",
        message: event.error ?? "Unknown error",
        at: event.updatedAt,
      })),
      ...runs.map((run) => ({
        id: run._id as string,
        source: run.node ? `${run.workflow} / ${run.node}` : run.workflow,
        message: run.message,
        at: run._creationTime,
      })),
    ].sort((a, b) => b.at - a.at)
  },
})
