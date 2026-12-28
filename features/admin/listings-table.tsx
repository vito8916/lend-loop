"use client"

import { useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { BadgeCheckIcon, EllipsisIcon, EyeIcon, Trash2Icon } from "lucide-react"

import { ConfirmDialog } from "@/components/confirm-button"
import { DataTable } from "@/components/data-table/data-table"
import type { Features } from "@/components/data-table/features"
import { EmptyList, ListSkeleton } from "@/components/list-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api } from "@/convex/_generated/api"
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/features/tools/labels"
import { ToolPhoto } from "@/features/tools/tool-photo"
import { formatRange } from "@/lib/format"

type Tool = FunctionReturnType<typeof api.tools.list>[number]

function describeBooking(tool: Tool) {
  const next = tool.booked.at(0)
  if (!next) return "No bookings"
  // An overdue loan has no known end, so only its start is shown.
  return tool.available
    ? `Booked ${formatRange(next.startDate, next.endDate)}`
    : `Since ${formatRange(next.startDate, next.startDate)}`
}

function Availability({ tool }: { tool: Tool }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge variant={tool.available ? "secondary" : "outline"}>
        {tool.available ? "Available" : "On loan"}
      </Badge>
      <span className="text-xs text-muted-foreground">
        {describeBooking(tool)}
      </span>
    </div>
  )
}

function ListingActions({ tool }: { tool: Tool }) {
  const remove = useMutation(api.tools.remove)
  const [dialog, setDialog] = useState<"details" | "remove" | null>(null)
  const close = () => setDialog(null)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${tool.name}`}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => setDialog("details")}>
            <EyeIcon />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDialog("remove")}
          >
            <Trash2Icon />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={dialog === "details"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="break-words">{tool.name}</DialogTitle>
            <DialogDescription>
              {CATEGORY_LABELS[tool.category]} ·{" "}
              {CONDITION_LABELS[tool.condition]} · From {tool.ownerName}
            </DialogDescription>
          </DialogHeader>
          <ToolPhoto tool={tool} className="aspect-video rounded-lg" />
          <p className="break-words">{tool.description}</p>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={dialog === "remove"}
        onOpenChange={close}
        label="Remove"
        title={`Remove “${tool.name}”?`}
        description="Pending requests will be declined. A loan in progress stays open until the tool is returned."
        success="Listing removed"
        onConfirm={() => remove({ toolId: tool.id })}
      />
    </>
  )
}

const helper = createColumnHelper<Features, Tool>()
const columns = helper.columns([
  helper.accessor("name", {
    header: "Tool",
    enableHiding: false,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <ToolPhoto tool={row.original} className="size-10 rounded-md" />
        <span className="max-w-56 truncate font-medium">
          {row.original.name}
        </span>
      </div>
    ),
  }),
  helper.accessor((tool) => CATEGORY_LABELS[tool.category], {
    id: "category",
    header: "Category",
    meta: { filter: true },
    cell: ({ getValue }) => <Badge variant="secondary">{getValue()}</Badge>,
  }),
  helper.accessor((tool) => CONDITION_LABELS[tool.condition], {
    id: "condition",
    header: "Condition",
    meta: { filter: true },
  }),
  helper.accessor("ownerName", {
    header: "Owner",
    meta: { filter: true },
    cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        {row.original.ownerName}
        {row.original.trustedLender && (
          <BadgeCheckIcon
            role="img"
            aria-label="Trusted Lender"
            className="size-4 text-muted-foreground"
          />
        )}
      </span>
    ),
  }),
  helper.accessor((tool) => (tool.available ? "Available" : "On loan"), {
    id: "availability",
    header: "Availability",
    meta: { filter: true },
    cell: ({ row }) => <Availability tool={row.original} />,
  }),
  helper.display({
    id: "actions",
    header: "Actions",
    enableHiding: false,
    cell: ({ row }) => <ListingActions tool={row.original} />,
  }),
])

export function ListingsTable() {
  const tools = useQuery(api.tools.list, {})
  if (!tools) return <ListSkeleton />
  if (tools.length === 0) {
    return (
      <EmptyList
        title="No listings yet"
        description="Tools will show up here once members list them."
      />
    )
  }
  return (
    <DataTable columns={columns} data={tools} searchLabel="Search listings" />
  )
}
