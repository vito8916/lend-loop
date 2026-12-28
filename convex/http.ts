import { httpRouter } from "convex/server"
import { z } from "zod"

import { internal } from "./_generated/api"
import { httpAction, type ActionCtx } from "./_generated/server"
import { verifyRequest } from "./lib/signing"

const MAX_BODY_CHARS = 10_000

const outcome = {
  status: z.enum(["sent", "failed"]),
  error: z.string().max(500).optional(),
}
const notificationSchema = z.object({ key: z.string().max(200), ...outcome })
const reminderSchema = z.object({
  loanId: z.string().max(100),
  reminderDate: z.iso.date(),
  ...outcome,
})
const workflowErrorSchema = z.object({
  executionId: z.string().min(1).max(100),
  workflow: z.string().max(200),
  node: z.string().max(200).optional(),
  message: z.string().max(500),
})

const json = (body: unknown, status = 200) => Response.json(body, { status })

/** Verifies the n8n signature before the handler sees anything. */
function signedAction(
  handler: (ctx: ActionCtx, body: string) => Promise<Response>
) {
  return httpAction(async (ctx, request) => {
    const secret = process.env.N8N_CALLBACK_SECRET
    if (!secret) return json({ error: "Not configured" }, 503)
    const body = await request.text()
    if (body.length > MAX_BODY_CHARS) return json({ error: "Too large" }, 413)
    if (!(await verifyRequest(secret, request, body))) {
      return json({ error: "Invalid signature" }, 401)
    }
    return handler(ctx, body)
  })
}

function parse<T>(schema: z.ZodType<T>, body: string): T | null {
  try {
    return schema.parse(JSON.parse(body))
  } catch {
    return null
  }
}

const http = httpRouter()

http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: signedAction(async (ctx) =>
    json({ loans: await ctx.runQuery(internal.automation.listOverdue) })
  ),
})

http.route({
  path: "/n8n/notifications",
  method: "POST",
  handler: signedAction(async (ctx, body) => {
    const data = parse(notificationSchema, body)
    if (!data) return json({ error: "Invalid body" }, 400)
    const found = await ctx.runMutation(internal.automation.recordOutcome, data)
    return found ? json({ ok: true }) : json({ error: "Not found" }, 404)
  }),
})

http.route({
  path: "/n8n/reminders",
  method: "POST",
  handler: signedAction(async (ctx, body) => {
    const data = parse(reminderSchema, body)
    if (!data) return json({ error: "Invalid body" }, 400)
    const found = await ctx.runMutation(
      internal.automation.recordReminder,
      data
    )
    return found ? json({ ok: true }) : json({ error: "Not found" }, 404)
  }),
})

http.route({
  path: "/n8n/workflow-errors",
  method: "POST",
  handler: signedAction(async (ctx, body) => {
    const data = parse(workflowErrorSchema, body)
    if (!data) return json({ error: "Invalid body" }, 400)
    await ctx.runMutation(internal.automation.recordWorkflowError, data)
    return json({ ok: true })
  }),
})

export default http
