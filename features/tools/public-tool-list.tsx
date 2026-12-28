"use client"

import { useQuery } from "convex/react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { Badge } from "@/components/ui/badge"
import { api } from "@/convex/_generated/api"
import { CATEGORY_LABELS } from "@/features/tools/labels"

export function PublicToolList() {
  const tools = useQuery(api.tools.listPublic)
  if (!tools) return <ListSkeleton />
  if (tools.length === 0) {
    return (
      <EmptyList
        title="No tools available right now"
        description="Sign in to be the first to share one."
      />
    )
  }
  return (
    <ul className="divide-y rounded-lg border">
      {tools.map((tool, index) => (
        <li
          key={index}
          className="flex items-center justify-between gap-4 px-4 py-3"
        >
          <span className="min-w-0 break-words">{tool.name}</span>
          <Badge variant="secondary">{CATEGORY_LABELS[tool.category]}</Badge>
        </li>
      ))}
    </ul>
  )
}
