"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { useQuery } from "convex/react"
import {
  BellIcon,
  CircleDashedIcon,
  HandHelpingIcon,
  UserIcon,
} from "lucide-react"

import {
  badgeCellSkeleton,
  buttonCellSkeleton,
  photoCellSkeleton,
} from "@/components/data-table/cell-skeletons"
import { DataTable } from "@/components/data-table/data-table"
import type { Features } from "@/components/data-table/features"
import { EmptyList } from "@/components/list-states"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { api } from "@/convex/_generated/api"
import { ToolCell } from "@/features/admin/tool-cell"
import {
  LoanActivity,
  LoanStatusBadge,
  loanStatusLabel,
  type Loan,
} from "@/features/loans/loan-status"
import { useTransientState } from "@/hooks/use-transient-state"
import { formatRange } from "@/lib/format"

function latestAutomation(loan: Loan) {
  const latest = loan.activity.at(0)
  if (!latest) return "None yet"
  if (latest.status === "sent") return "Sent"
  return latest.status === "failed" ? "Failed" : "On its way"
}

function ActivityDialog({ loan }: { loan: Loan }) {
  const [open, setOpen] = useTransientState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Activity
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{loan.toolName}</DialogTitle>
          <DialogDescription>
            {loan.lenderName} to {loan.borrowerName},{" "}
            {formatRange(loan.startDate, loan.endDate)}
          </DialogDescription>
        </DialogHeader>
        {loan.activity.length > 0 ? (
          <LoanActivity loan={loan} />
        ) : (
          <p className="text-muted-foreground">No notifications yet.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}

const helper = createColumnHelper<Features, Loan>()
const columns = helper.columns([
  helper.accessor("toolName", {
    header: "Tool",
    meta: { skeleton: photoCellSkeleton },
    enableHiding: false,
    cell: ({ row: { original: loan } }) => (
      <ToolCell
        tool={{
          name: loan.toolName,
          category: loan.toolCategory,
          imageUrl: loan.toolImageUrl,
        }}
      />
    ),
  }),
  helper.accessor("lenderName", {
    header: "Lender",
    meta: { filter: HandHelpingIcon },
  }),
  helper.accessor("borrowerName", {
    header: "Borrower",
    meta: { filter: UserIcon },
  }),
  helper.accessor("startDate", {
    header: "Dates",
    enableGlobalFilter: false,
    cell: ({ row }) =>
      formatRange(row.original.startDate, row.original.endDate),
  }),
  helper.accessor(loanStatusLabel, {
    id: "status",
    header: "Status",
    meta: { filter: CircleDashedIcon, skeleton: badgeCellSkeleton },
    cell: ({ row }) => <LoanStatusBadge loan={row.original} />,
  }),
  helper.accessor(latestAutomation, {
    id: "automation",
    header: "Last notification",
    meta: { filter: BellIcon },
  }),
  helper.display({
    id: "actions",
    header: "Actions",
    enableHiding: false,
    meta: { skeleton: buttonCellSkeleton },
    cell: ({ row }) => <ActivityDialog loan={row.original} />,
  }),
])

export function LoansTableSkeleton() {
  return (
    <DataTable columns={columns} data={undefined} searchLabel="Search loans" />
  )
}

export function LoansTable() {
  const loans = useQuery(api.loans.listAll)
  if (loans?.length === 0) {
    return (
      <EmptyList
        title="No loans yet"
        description="Requests will show up here."
      />
    )
  }
  return <DataTable columns={columns} data={loans} searchLabel="Search loans" />
}
