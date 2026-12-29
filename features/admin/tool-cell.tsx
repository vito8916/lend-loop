import type { ComponentProps } from "react"

import { ToolPhoto } from "@/features/tools/tool-photo"

export function ToolCell({
  tool,
}: Pick<ComponentProps<typeof ToolPhoto>, "tool">) {
  return (
    <div className="flex items-center gap-3">
      <ToolPhoto tool={tool} className="size-10 rounded-md" />
      <span className="max-w-56 truncate font-medium">{tool.name}</span>
    </div>
  )
}
