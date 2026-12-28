import type { ReactNode } from "react"
import Image from "next/image"
import type { FunctionReturnType } from "convex/server"
import { WrenchIcon } from "lucide-react"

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
      <div className="relative flex aspect-video items-center justify-center bg-muted text-muted-foreground">
        {tool.imageUrl ? (
          // Already resized before upload, so it needs no optimizing.
          <Image
            src={tool.imageUrl}
            alt={`Photo of ${tool.name}`}
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <WrenchIcon aria-hidden="true" />
        )}
      </div>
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
