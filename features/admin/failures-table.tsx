"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { WorkflowIcon } from "lucide-react"

import { DataTable } from "@/components/data-table/data-table"
import type { Features } from "@/components/data-table/features"
import { EmptyList, ListSkeleton } from "@/components/list-states"
import { api } from "@/convex/_generated/api"
import { timeAgo } from "@/lib/format"

type Failure = FunctionReturnType<typeof api.automation.listFailures>[number]

const helper = createColumnHelper<Features, Failure>()
const columns = helper.columns([
  helper.accessor("source", {
    header: "Source",
    enableHiding: false,
    meta: { filter: WorkflowIcon, className: "whitespace-normal" },
  }),
  helper.accessor("message", {
    header: "Error",
    meta: { className: "whitespace-normal" },
  }),
  helper.accessor("at", {
    header: "When",
    enableGlobalFilter: false,
    cell: ({ getValue }) => timeAgo(getValue()),
  }),
])

export function FailuresTable() {
  const failures = useQuery(api.automation.listFailures)
  if (!failures) return <ListSkeleton />
  if (failures.length === 0) {
    return (
      <EmptyList
        title="No failures"
        description="Failed notifications and n8n runs are listed here."
      />
    )
  }
  return (
    <DataTable
      columns={columns}
      data={failures}
      searchLabel="Search failures"
    />
  )
}
