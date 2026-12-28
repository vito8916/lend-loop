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
import { formatRange, timeAgo } from "@/lib/format"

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

export function LoanCard({
  loan,
  people,
  children,
}: {
  loan: Loan
  people: string
  children?: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="break-words">{loan.toolName}</CardTitle>
        <CardDescription>
          {people} · {formatRange(loan.startDate, loan.endDate)}
        </CardDescription>
        <CardAction>
          <Badge
            variant={
              loan.overdue
                ? "destructive"
                : loan.status === "approved"
                  ? "default"
                  : "secondary"
            }
          >
            {loan.overdue ? "Overdue" : STATUS_LABELS[loan.status]}
          </Badge>
        </CardAction>
      </CardHeader>
      {loan.activity.length > 0 && (
        <CardContent>
          <ul
            aria-label="Automation activity"
            className="flex flex-col gap-1 text-muted-foreground"
          >
            {loan.activity.map((event) => (
              <li key={event.id}>{describeActivity(event)}</li>
            ))}
          </ul>
        </CardContent>
      )}
      {children && <CardFooter className="gap-2">{children}</CardFooter>}
    </Card>
  )
}
