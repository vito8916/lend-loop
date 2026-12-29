"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import {
  BadgeCheckIcon,
  CalendarCheckIcon,
  EllipsisIcon,
  EyeIcon,
  GaugeIcon,
  TagIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react"

import { ConfirmDialog } from "@/components/confirm-button"
import {
  badgeCellSkeleton,
  photoCellSkeleton,
} from "@/components/data-table/cell-skeletons"
import { DataTable } from "@/components/data-table/data-table"
import type { Features } from "@/components/data-table/features"
import { EmptyList } from "@/components/list-states"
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
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/convex/_generated/api"
import { ToolCell } from "@/features/admin/tool-cell"
import { describeBooking } from "@/features/tools/describe-booking"
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/features/tools/labels"
import { ToolPhoto } from "@/features/tools/tool-photo"
import { useTransientState } from "@/hooks/use-transient-state"

type Tool = FunctionReturnType<typeof api.tools.list>[number]

function Availability({ tool }: { tool: Tool }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge variant={tool.available ? "secondary" : "outline"}>
        {tool.available ? "Available" : "On loan"}
      </Badge>
      <span className="text-xs text-muted-foreground">
        {tool.booked.length > 0 ? describeBooking(tool) : "No bookings"}
      </span>
    </div>
  )
}

function ListingActions({ tool }: { tool: Tool }) {
  const remove = useMutation(api.tools.remove)
  const [dialog, setDialog] = useTransientState<"details" | "remove" | null>(
    null
  )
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
              {CATEGORY_LABELS[tool.category]},{" "}
              {CONDITION_LABELS[tool.condition]}, From {tool.ownerName}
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
    meta: { skeleton: photoCellSkeleton },
    enableHiding: false,
    cell: ({ row }) => <ToolCell tool={row.original} />,
  }),
  helper.accessor((tool) => CATEGORY_LABELS[tool.category], {
    id: "category",
    header: "Category",
    meta: { filter: TagIcon, skeleton: badgeCellSkeleton },
    cell: ({ getValue }) => <Badge variant="secondary">{getValue()}</Badge>,
  }),
  helper.accessor((tool) => CONDITION_LABELS[tool.condition], {
    id: "condition",
    header: "Condition",
    meta: { filter: GaugeIcon },
  }),
  helper.accessor("ownerName", {
    header: "Owner",
    meta: { filter: UserIcon },
    cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        {row.original.ownerName}
        {row.original.trustedLender && (
          <BadgeCheckIcon
            role="img"
            aria-label="Trusted Lender"
            className="size-4 text-primary"
          />
        )}
      </span>
    ),
  }),
  helper.accessor((tool) => (tool.available ? "Available" : "On loan"), {
    id: "availability",
    header: "Availability",
    meta: {
      filter: CalendarCheckIcon,
      skeleton: (
        <div className="flex flex-col gap-1">
          <Skeleton className="h-6 w-18" />
          <Skeleton className="h-4 w-20" />
        </div>
      ),
    },
    cell: ({ row }) => <Availability tool={row.original} />,
  }),
  helper.display({
    id: "actions",
    header: "Actions",
    enableHiding: false,
    meta: { skeleton: <Skeleton className="size-8" /> },
    cell: ({ row }) => <ListingActions tool={row.original} />,
  }),
])

export function ListingsTable() {
  const tools = useQuery(api.tools.list, {})
  if (tools?.length === 0) {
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
