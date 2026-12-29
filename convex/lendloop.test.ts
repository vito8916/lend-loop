/// <reference types="vite/client" />
import { convexTest } from "convex-test"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { api, internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"
import { sign } from "./lib/signing"
import schema from "./schema"

const modules = import.meta.glob("./**/*.ts")
const WEBHOOK_SECRET = "test-webhook-secret"
const CALLBACK_SECRET = "test-callback-secret"
const DRILL = {
  name: "Drill",
  category: "power_tools" as const,
  condition: "good" as const,
  description: "18V cordless",
}
const RANGE = { startDate: "2030-05-10", endDate: "2030-05-12" }

const n8n = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2030-05-01T12:00:00Z"))
  vi.stubEnv("N8N_WEBHOOK_URL", "http://n8n.test/webhook")
  vi.stubEnv("N8N_WEBHOOK_SECRET", WEBHOOK_SECRET)
  vi.stubEnv("N8N_CALLBACK_SECRET", CALLBACK_SECRET)
  n8n.mockReset().mockImplementation(async () => new Response(null))
  vi.stubGlobal("fetch", n8n)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function setup() {
  const t = convexTest(schema, modules)
  const member = async (name: string) => {
    const email = `${name.toLowerCase()}@example.com`
    const as = t.withIdentity({ subject: name, name, email })
    await as.mutation(api.users.ensureCurrent, {})
    return as
  }
  const [olive, ben, cara, ada] = [
    await member("Olive"),
    await member("Ben"),
    await member("Cara"),
    await member("Ada"),
  ]
  await t.mutation(internal.users.setRole, {
    email: "ada@example.com",
    role: "admin",
  })
  const toolId = await olive.mutation(api.tools.create, DRILL)
  const flush = () => t.finishAllScheduledFunctions(vi.runAllTimers)
  return { t, olive, ben, cara, ada, toolId, flush }
}

type T = Awaited<ReturnType<typeof setup>>["t"]

async function signedFetch(
  t: T,
  path: string,
  data?: unknown,
  { secret = CALLBACK_SECRET, signedPath = path, age = 0 } = {}
) {
  const method = data === undefined ? "GET" : "POST"
  const body = data === undefined ? "" : JSON.stringify(data)
  const timestamp = String(Math.floor(Date.now() / 1000) - age)
  return t.fetch(path, {
    method,
    headers: {
      "x-lendloop-timestamp": timestamp,
      "x-lendloop-signature": await sign(
        secret,
        `${timestamp}.${method}.${signedPath}.${body}`
      ),
    },
    ...(method === "POST" && { body }),
  })
}

describe("access control", () => {
  test("anonymous visitors see only names and categories", async () => {
    const { t, toolId } = await setup()
    expect(await t.query(api.tools.listPublic, {})).toEqual([
      { name: "Drill", category: "power_tools" },
    ])
    await expect(t.query(api.tools.list, {})).rejects.toThrow("sign in")
    await expect(t.mutation(api.tools.create, DRILL)).rejects.toThrow("sign in")
    await expect(
      t.mutation(api.loans.request, { toolId, ...RANGE })
    ).rejects.toThrow("sign in")
  })

  test("members can't edit or remove someone else's listing", async () => {
    const { ben, toolId } = await setup()
    await expect(
      ben.mutation(api.tools.update, { toolId, ...DRILL })
    ).rejects.toThrow("not found")
    await expect(ben.mutation(api.tools.remove, { toolId })).rejects.toThrow(
      "not found"
    )
  })

  test("a session without an email can't create a profile", async () => {
    const { t } = await setup()
    // What Clerk sends until the session token claims are configured.
    const as = t.withIdentity({ subject: "nomail", email: undefined })
    await expect(as.mutation(api.users.ensureCurrent, {})).rejects.toThrow(
      "no email address"
    )
  })

  test("members can't use admin functions", async () => {
    const { t, ben } = await setup()
    const userId = await t.run(
      async (ctx) => (await ctx.db.query("users").first())!._id
    )
    const denied = "don't have permission"
    await expect(ben.query(api.loans.listAll, {})).rejects.toThrow(denied)
    await expect(ben.query(api.users.listForAdmin, {})).rejects.toThrow(denied)
    await expect(ben.query(api.automation.listFailures, {})).rejects.toThrow(
      denied
    )
    await expect(
      ben.mutation(api.users.setTrustedLender, { userId, trusted: true })
    ).rejects.toThrow(denied)
  })

  test("admins can trust lenders, view loans and remove any listing", async () => {
    const { t, ada, ben, toolId } = await setup()
    await ben.mutation(api.loans.request, { toolId, ...RANGE })
    const olive = (await ada.query(api.users.listForAdmin, {})).find(
      (user) => user.name === "Olive"
    )!
    await ada.mutation(api.users.setTrustedLender, {
      userId: olive.id,
      trusted: true,
    })
    expect((await ben.query(api.tools.list, {}))[0].trustedLender).toBe(true)
    expect(await ada.query(api.loans.listAll, {})).toHaveLength(1)
    await ada.mutation(api.tools.remove, { toolId })
    expect(await t.query(api.tools.listPublic, {})).toEqual([])
    // Pending requests are declined, not left hanging.
    expect((await ben.query(api.loans.listMyRequests, {}))[0].status).toBe(
      "declined"
    )
  })

  test("only the lender decides, and outsiders can't cancel", async () => {
    const { ben, cara, ada, toolId } = await setup()
    const loanId = await ben.mutation(api.loans.request, { toolId, ...RANGE })
    for (const actor of [ben, cara, ada]) {
      for (const action of [
        api.loans.approve,
        api.loans.decline,
        api.loans.markReturned,
      ]) {
        await expect(actor.mutation(action, { loanId })).rejects.toThrow(
          "not found"
        )
      }
    }
    for (const actor of [cara, ada]) {
      await expect(
        actor.mutation(api.loans.cancel, { loanId })
      ).rejects.toThrow("not found")
    }
    expect(await cara.query(api.loans.listMyRequests, {})).toEqual([])
    expect(await cara.query(api.loans.listIncoming, {})).toEqual([])
  })
})

describe("photos", () => {
  const store = (t: T, type = "image/jpeg", bytes = 10) =>
    t.run((ctx) =>
      ctx.storage.store(new Blob([new Uint8Array(bytes)], { type }))
    )
  const exists = (t: T, id: Id<"_storage">) =>
    t.run(async (ctx) => (await ctx.db.system.get(id)) !== null)

  test("only members can upload, and only owners can attach", async () => {
    const { t, ben, toolId } = await setup()
    await expect(t.mutation(api.tools.generateUploadUrl, {})).rejects.toThrow(
      "sign in"
    )
    const imageId = await store(t)
    await expect(
      ben.mutation(api.tools.update, { toolId, ...DRILL, imageId })
    ).rejects.toThrow("not found")
  })

  test("rejects other file types, large files and reused photos", async () => {
    const { t, olive, ben } = await setup()
    const attempt = (imageId: Id<"_storage">) =>
      ben.mutation(api.tools.create, { ...DRILL, imageId })
    await expect(attempt(await store(t, "image/svg+xml"))).rejects.toThrow(
      "JPEG"
    )
    await expect(
      attempt(await store(t, "image/jpeg", 2 * 1024 * 1024 + 1))
    ).rejects.toThrow("2 MB")
    const imageId = await store(t)
    await olive.mutation(api.tools.create, { ...DRILL, imageId })
    await expect(attempt(imageId)).rejects.toThrow("no longer available")
  })

  test("photos stay private and are deleted with their listing", async () => {
    const { t, olive, ben, toolId } = await setup()
    const [first, second] = [await store(t), await store(t)]
    const save = (imageId?: Id<"_storage"> | null) =>
      olive.mutation(api.tools.update, { toolId, ...DRILL, imageId })
    await save(first)
    await save() // an edit without a photo change keeps it
    expect((await ben.query(api.tools.list, {}))[0].imageUrl).toBeTruthy()
    expect(await t.query(api.tools.listPublic, {})).toEqual([
      { name: "Drill", category: "power_tools" },
    ])
    await save(second)
    expect([await exists(t, first), await exists(t, second)]).toEqual([
      false,
      true,
    ])
    await olive.mutation(api.tools.remove, { toolId })
    expect(await exists(t, second)).toBe(false)
  })

  test("tool and profile photos reach the right screens", async () => {
    const { t, olive, ben, ada, toolId } = await setup()
    const imageId = await store(t)
    await olive.mutation(api.tools.update, { toolId, ...DRILL, imageId })
    await ben.mutation(api.loans.request, { toolId, ...RANGE })
    expect((await ada.query(api.loans.listAll, {}))[0]).toMatchObject({
      toolCategory: "power_tools",
      toolImageUrl: expect.any(String),
    })

    const photoOf = async (name: string) =>
      (await ada.query(api.users.listForAdmin, {})).find(
        (member) => member.name === name
      )?.pictureUrl
    expect(await photoOf("Ben")).toBeNull()
    const pictureUrl = "https://img.example.com/ben.png"
    await t
      .withIdentity({
        subject: "Ben",
        name: "Ben",
        email: "ben@example.com",
        pictureUrl,
      })
      .mutation(api.users.ensureCurrent, {})
    expect(await photoOf("Ben")).toBe(pictureUrl)

    await ben.mutation(api.tools.create, { ...DRILL, name: "Ladder" })
    const ladder = (await olive.query(api.tools.list, {})).find(
      (tool) => tool.name === "Ladder"
    )
    expect(ladder?.ownerPictureUrl).toBe(pictureUrl)
  })

  test("the cleanup only deletes old, unused photos", async () => {
    const { t, olive, toolId } = await setup()
    const [used, unused] = [await store(t), await store(t)]
    await olive.mutation(api.tools.update, { toolId, ...DRILL, imageId: used })
    await t.mutation(internal.tools.deleteUnusedImages, {})
    expect(await exists(t, unused)).toBe(true)
    vi.setSystemTime(new Date("2030-05-03T12:00:00Z"))
    await t.mutation(internal.tools.deleteUnusedImages, {})
    expect([await exists(t, used), await exists(t, unused)]).toEqual([
      true,
      false,
    ])
  })
})

describe("loan rules", () => {
  test("rejects invalid dates and borrowing your own tool", async () => {
    const { olive, ben, toolId } = await setup()
    const attempt = (startDate: string, endDate: string) =>
      ben.mutation(api.loans.request, { toolId, startDate, endDate })
    await expect(attempt("2030-04-30", "2030-05-02")).rejects.toThrow("past")
    await expect(attempt("2030-05-12", "2030-05-10")).rejects.toThrow("after")
    await expect(attempt("2030-02-30", "2030-05-10")).rejects.toThrow("valid")
    await expect(attempt("2030-05-01", "2030-12-01")).rejects.toThrow("at most")
    await expect(
      olive.mutation(api.loans.request, { toolId, ...RANGE })
    ).rejects.toThrow("your own")
  })

  test("a tool can't be approved twice for overlapping dates", async () => {
    const { olive, ben, cara, toolId } = await setup()
    const first = await ben.mutation(api.loans.request, { toolId, ...RANGE })
    const second = await cara.mutation(api.loans.request, {
      toolId,
      startDate: RANGE.endDate, // shares a single day
      endDate: "2030-05-15",
    })
    await olive.mutation(api.loans.approve, { loanId: first })
    await expect(
      olive.mutation(api.loans.approve, { loanId: second })
    ).rejects.toThrow("already booked")
    await olive.mutation(api.loans.cancel, { loanId: first })
    await olive.mutation(api.loans.approve, { loanId: second })
    await expect(
      olive.mutation(api.loans.decline, { loanId: second })
    ).rejects.toThrow("already approved")
  })

  test("a loan is cancelled before it starts, and returned after", async () => {
    const { olive, ben, toolId } = await setup()
    const loanId = await ben.mutation(api.loans.request, { toolId, ...RANGE })
    await expect(olive.mutation(api.loans.cancel, { loanId })).rejects.toThrow(
      "Decline"
    )
    await olive.mutation(api.loans.approve, { loanId })
    await expect(
      olive.mutation(api.loans.markReturned, { loanId })
    ).rejects.toThrow("hasn't started")
    vi.setSystemTime(new Date(`${RANGE.startDate}T00:00:00Z`))
    for (const actor of [olive, ben]) {
      await expect(
        actor.mutation(api.loans.cancel, { loanId })
      ).rejects.toThrow("already started")
    }
    await olive.mutation(api.loans.markReturned, { loanId })
  })

  test("an overdue tool stays unavailable until it is returned", async () => {
    const { t, olive, ben, cara, toolId } = await setup()
    const loanId = await ben.mutation(api.loans.request, { toolId, ...RANGE })
    await olive.mutation(api.loans.approve, { loanId })
    expect(await t.query(api.tools.listPublic, {})).toHaveLength(1)
    vi.setSystemTime(new Date("2030-05-20T12:00:00Z"))
    expect(await t.query(api.tools.listPublic, {})).toHaveLength(0)
    await expect(
      cara.mutation(api.loans.request, {
        toolId,
        startDate: "2030-05-20",
        endDate: "2030-05-21",
      })
    ).rejects.toThrow("already booked")
    await expect(olive.mutation(api.tools.remove, { toolId })).rejects.toThrow(
      "mark it returned"
    )
    await olive.mutation(api.loans.markReturned, { loanId })
    expect(await t.query(api.tools.listPublic, {})).toHaveLength(1)
  })
})

describe("outbound notifications", () => {
  test("sends a signed, minimal payload to the lender", async () => {
    const { ben, toolId, flush } = await setup()
    await ben.mutation(api.loans.request, { toolId, ...RANGE })
    await flush()
    expect(n8n).toHaveBeenCalledTimes(1)
    const init = n8n.mock.calls[0][1]!
    const headers = init.headers as Record<string, string>
    expect(headers["x-lendloop-signature"]).toBe(
      await sign(
        WEBHOOK_SECRET,
        `${headers["x-lendloop-timestamp"]}.${init.body}`
      )
    )
    expect(JSON.parse(init.body as string)).toEqual({
      key: expect.stringMatching(/^loan:.+:requested$/),
      status: "requested",
      toolName: "Drill",
      ...RANGE,
      recipient: { name: "Olive", email: "olive@example.com" },
    })
  })

  test("a cancellation goes to the side that didn't cancel", async () => {
    const { olive, ben, toolId, flush } = await setup()
    for (const [actor, cancelledBy, name] of [
      [olive, "lender", "Ben"],
      [ben, "borrower", "Olive"],
    ] as const) {
      const loanId = await ben.mutation(api.loans.request, { toolId, ...RANGE })
      await olive.mutation(api.loans.approve, { loanId })
      await flush()
      await actor.mutation(api.loans.cancel, { loanId })
      await flush()
      const body = n8n.mock.lastCall![1]!.body as string
      expect(JSON.parse(body)).toMatchObject({
        status: "cancelled",
        cancelledBy,
        recipient: { name },
      })
    }
  })

  test("retries, then surfaces the failure to admins", async () => {
    n8n.mockImplementation(async () => new Response(null, { status: 500 }))
    const { ada, ben, toolId, flush } = await setup()
    await ben.mutation(api.loans.request, { toolId, ...RANGE })
    await flush()
    expect(n8n).toHaveBeenCalledTimes(5)
    expect(await ada.query(api.automation.listFailures, {})).toMatchObject([
      { source: "Loan notification", message: "n8n responded with 500" },
    ])
  })
})

describe("inbound n8n endpoints", () => {
  async function withOverdueLoan() {
    const context = await setup()
    const { olive, ben, toolId, flush } = context
    const loanId: Id<"loans"> = await ben.mutation(api.loans.request, {
      toolId,
      ...RANGE,
    })
    await olive.mutation(api.loans.approve, { loanId })
    await flush()
    vi.setSystemTime(new Date("2030-05-13T09:00:00Z"))
    return { ...context, loanId }
  }

  test("rejects missing, forged, stale and cross-endpoint signatures", async () => {
    const { t } = await withOverdueLoan()
    const path = "/n8n/overdue-loans"
    const statuses = [
      await t.fetch(path, { method: "GET" }),
      await signedFetch(t, path, undefined, { secret: WEBHOOK_SECRET }),
      await signedFetch(t, path, undefined, { age: 600 }),
      await signedFetch(t, path, undefined, { signedPath: "/n8n/reminders" }),
    ].map((response) => response.status)
    expect(statuses).toEqual([401, 401, 401, 401])
  })

  test("a reminder is recorded once per day, however often it is retried", async () => {
    const { t, ben, loanId } = await withOverdueLoan()
    const overdue = async () =>
      (await (await signedFetch(t, "/n8n/overdue-loans")).json()).loans
    expect(await overdue()).toEqual([
      {
        loanId,
        reminderDate: "2030-05-13",
        toolName: "Drill",
        endDate: RANGE.endDate,
        recipient: { name: "Ben", email: "ben@example.com" },
      },
    ])
    const report = (status: string) =>
      signedFetch(t, "/n8n/reminders", {
        loanId,
        reminderDate: "2030-05-13",
        status,
      })
    // A failed reminder is offered again; a sent one is final.
    expect((await report("failed")).status).toBe(200)
    expect(await overdue()).toHaveLength(1)
    await report("sent")
    await report("sent")
    await report("failed")
    expect(await overdue()).toEqual([])
    const [loan] = await ben.query(api.loans.listMyRequests, {})
    expect(
      loan.activity.filter((event) => event.kind === "overdue_reminder")
    ).toMatchObject([{ status: "sent" }])
    vi.setSystemTime(new Date("2030-05-14T09:00:00Z"))
    expect(await overdue()).toHaveLength(1)
  })

  test("records notification outcomes and workflow errors idempotently", async () => {
    const { t, ada, loanId } = await withOverdueLoan()
    const key = `loan:${loanId}:approved`
    const path = "/n8n/notifications"
    await signedFetch(t, path, { key, status: "sent" })
    await signedFetch(t, path, { key, status: "failed", error: "late" })
    const failure = { executionId: "7", workflow: "Reminders", message: "SMTP" }
    await signedFetch(t, "/n8n/workflow-errors", failure)
    await signedFetch(t, "/n8n/workflow-errors", failure)
    expect(await ada.query(api.automation.listFailures, {})).toMatchObject([
      { source: "Reminders", message: "SMTP" },
    ])
    expect((await signedFetch(t, path, { key: "x" })).status).toBe(400)
    expect(
      (await signedFetch(t, path, { key: "x", status: "sent" })).status
    ).toBe(404)
  })
})
