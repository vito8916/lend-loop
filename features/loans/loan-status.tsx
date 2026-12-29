import { cn } from "cn"
import type { FunctionReturnType } from "convex/server"

import { Badge } from "@/components/ui/badge"
import type { api } from "@/convex/_generated/api"
import { timeAgo } from "@/lib/format"

export type Loan = FunctionReturnType<typeof api.loans.listIncoming>[number]

const STATUS_LABELS: Record<Loan["status"], string> = {
  requested: "Waiting for approval",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
  returned: "Returned",
}

const NOTIFICATION_LABELS: Record<Loan["status"], string> = {
  requested: "Request notification",
  approved: "Approval notification",
  declined: "Decline notification",
  cancelled: "Cancellation notification",
  returned: "Return notification",
}

export function loanStatusLabel(loan: Loan) {
  return loan.overdue ? "Overdue" : STATUS_LABELS[loan.status]
}

const STATUS_TILES: Record<Loan["status"], string> = {
  requested: "bg-waiting",
  approved: "bg-approved",
  declined: "bg-muted",
  cancelled: "bg-muted",
  returned: "bg-muted",
}

export function loanTile(loan: Loan) {
  return loan.overdue ? "bg-overdue" : STATUS_TILES[loan.status]
}

export function LoanStatusBadge({ loan }: { loan: Loan }) {
  return (
    <Badge className={cn("text-foreground", loanTile(loan))}>
      {loanStatusLabel(loan)}
    </Badge>
  )
}

function describeActivity(event: Loan["activity"][number]) {
  const subject =
    event.kind === "overdue_reminder" || !event.loanStatus
      ? "Reminder"
      : NOTIFICATION_LABELS[event.loanStatus]
  if (event.status === "sent") return `${subject} sent ${timeAgo(event.at)}`
  if (event.status === "failed") {
    return `${subject} failed ${timeAgo(event.at)}`
  }
  return `${subject} on its way`
}

export function LoanActivity({ loan }: { loan: Loan }) {
  return (
    <ul
      aria-label="Automation activity"
      className="flex flex-col gap-1 text-sm text-muted-foreground"
    >
      {loan.activity.map((event) => (
        <li key={event.id}>{describeActivity(event)}</li>
      ))}
    </ul>
  )
}
