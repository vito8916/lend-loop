import type { ReactNode } from "react"
import type { FunctionReturnType } from "convex/server"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { api } from "@/convex/_generated/api"
import { describeBooking } from "@/features/tools/describe-booking"
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type Category,
} from "@/features/tools/labels"
import { ToolPhoto } from "@/features/tools/tool-photo"

type Tool = FunctionReturnType<typeof api.tools.listMine>[number]

/** The card's layout, shared by the public catalogue and the member pages. */
function CardLayout({
  tool,
  available,
  details,
  description,
  footer,
  heading: Heading,
}: {
  tool: { name: string; category: Category; imageUrl: string | null }
  available: boolean
  details: ReactNode
  description?: string
  footer: ReactNode
  heading: "h2" | "h3"
}) {
  return (
    <Card className="h-full gap-3 p-3">
      <div className="flex gap-3">
        <ToolPhoto tool={tool} className="size-18 rounded-md" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-start justify-between gap-2">
            <Heading className="min-w-0 text-base leading-snug font-semibold wrap-break-word">
              {tool.name}
            </Heading>
            <Badge
              variant="secondary"
              className={available ? "bg-approved" : "bg-waiting"}
            >
              {available ? "Available" : "On loan"}
            </Badge>
          </div>
          <div className="text-muted-foreground">{details}</div>
        </div>
      </div>
      {description && (
        <p className="line-clamp-2 wrap-break-word">{description}</p>
      )}
      <div className="mt-auto flex items-center gap-2 border-t pt-3">
        {footer}
      </div>
    </Card>
  )
}

export function ToolCard({
  tool,
  owner,
  children,
}: {
  tool: Tool
  owner?: ReactNode
  children: ReactNode
}) {
  return (
    <CardLayout
      heading="h2"
      tool={tool}
      available={tool.available}
      description={tool.description}
      details={
        <>
          <p>
            {CATEGORY_LABELS[tool.category]},{" "}
            {CONDITION_LABELS[tool.condition].toLowerCase()}
          </p>
          {tool.booked.length > 0 && (
            <p>
              {tool.available && "Booked "}
              {describeBooking(tool)}
            </p>
          )}
        </>
      }
      footer={
        <>
          {owner && (
            <div className="mr-auto flex min-w-0 items-center gap-1.5">
              {owner}
            </div>
          )}
          {children}
        </>
      }
    />
  )
}

/** Name and category only. The public list contains only available tools. */
export function PublicToolCard({
  tool,
  children,
}: {
  tool: { name: string; category: Category }
  children: ReactNode
}) {
  return (
    <CardLayout
      heading="h3"
      tool={{ ...tool, imageUrl: null }}
      available
      details={<p>{CATEGORY_LABELS[tool.category]}</p>}
      footer={<div className="ml-auto">{children}</div>}
    />
  )
}
