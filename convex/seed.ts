import { ConvexError, v } from "convex/values"

import type { Doc } from "./_generated/dataModel"
import { internalMutation } from "./_generated/server"

const DAY_MS = 24 * 60 * 60 * 1000
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)

type DemoTool = Pick<
  Doc<"tools">,
  "name" | "category" | "condition" | "description"
>

const NEIGHBORS: { name: string; trustedLender: boolean; tools: DemoTool[] }[] =
  [
    {
      name: "Maya Demo",
      trustedLender: true,
      tools: [
        {
          name: "Cordless drill",
          category: "power_tools",
          condition: "good",
          description: "18V with two batteries and a basic bit set.",
        },
        {
          name: "Hedge trimmer",
          category: "garden",
          condition: "fair",
          description: "Electric, 50 cm blade. Extension cord included.",
        },
        {
          name: "Orbital sander",
          category: "power_tools",
          condition: "like_new",
          description: "Takes standard 125 mm discs. A few grits included.",
        },
        {
          name: "Socket set",
          category: "hand_tools",
          condition: "good",
          description: "Metric, 8 to 24 mm, with a ratchet and case.",
        },
        {
          name: "Carpet cleaner",
          category: "cleaning",
          condition: "good",
          description: "Good for rugs and sofas. Bring your own detergent.",
        },
        {
          name: "Extension ladder",
          category: "other",
          condition: "good",
          description: "Reaches 6 m. Takes two people to carry.",
        },
      ],
    },
    {
      name: "Theo Demo",
      trustedLender: false,
      tools: [
        {
          name: "Four-person tent",
          category: "camping",
          condition: "like_new",
          description: "Used once. Pegs and ground sheet included.",
        },
        {
          name: "Stand mixer",
          category: "kitchen",
          condition: "good",
          description: "Whisk, paddle and dough hook. Heavy, so bring a bag.",
        },
        {
          name: "Tile cutter",
          category: "hand_tools",
          condition: "fair",
          description: "Manual, for tiles up to 60 cm. The wheel is new.",
        },
        {
          name: "Pasta machine",
          category: "kitchen",
          condition: "good",
          description:
            "Rolls sheets and cuts tagliatelle. Wipe it, don’t wash it.",
        },
        {
          name: "Camping stove",
          category: "camping",
          condition: "good",
          description: "Two burners. Gas canister not included.",
        },
        {
          name: "Folding table",
          category: "other",
          condition: "well_used",
          description: "Seats six. A few scratches, but steady.",
        },
      ],
    },
  ]

/**
 * Demo data for local review. Gives an existing member an overdue loan so that
 * the reminder workflow has something to do. Internal, so clients can't call it.
 */
export const demo = internalMutation({
  args: { email: v.string() },
  returns: v.null(),
  handler: async (ctx, { email }) => {
    const users = await ctx.db.query("users").collect()
    const borrower = users.find((user) => user.email === email)
    if (!borrower) {
      throw new ConvexError("Sign in to the app with this email first.")
    }
    if (users.some((user) => user.tokenIdentifier.startsWith("demo|"))) {
      throw new ConvexError("Demo data already exists.")
    }
    for (const [index, { tools, ...profile }] of NEIGHBORS.entries()) {
      const ownerId = await ctx.db.insert("users", {
        ...profile,
        tokenIdentifier: `demo|${index}`,
        email: `neighbor${index}@lendloop.example`,
        role: "user",
      })
      for (const [position, tool] of tools.entries()) {
        const toolId = await ctx.db.insert("tools", {
          ...tool,
          ownerId,
          removed: false,
        })
        if (index === 0 && position === 0) {
          await ctx.db.insert("loans", {
            toolId,
            lenderId: ownerId,
            borrowerId: borrower._id,
            startDate: daysFromNow(-6),
            endDate: daysFromNow(-2),
            status: "approved",
          })
        }
      }
    }
    return null
  },
})
