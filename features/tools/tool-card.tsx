import type { ReactNode } from "react"
import type { FunctionReturnType } from "convex/server"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { api } from "@/convex/_generated/api"
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/features/tools/labels"
import { ToolPhoto } from "@/features/tools/tool-photo"

type Tool = FunctionReturnType<typeof api.tools.listMine>[number]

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
    <Card className="pt-0">
      <ToolPhoto tool={tool} className="aspect-video" />
      <CardHeader>
        <CardTitle className="break-words">{tool.name}</CardTitle>
        <CardDescription>
          {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
        </CardDescription>
        <CardAction>
          <Badge variant={tool.available ? "secondary" : "outline"}>
            {tool.available ? "Available" : "On loan"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <p className="break-words">{tool.description}</p>
        {owner}
      </CardContent>
      <CardFooter className="gap-2">{children}</CardFooter>
    </Card>
  )
}
