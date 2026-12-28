import type { ReactNode } from "react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  LoanActivity,
  LoanStatusBadge,
  type Loan,
} from "@/features/loans/loan-status"
import { formatRange } from "@/lib/format"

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
          <LoanStatusBadge loan={loan} />
        </CardAction>
      </CardHeader>
      {loan.activity.length > 0 && (
        <CardContent>
          <LoanActivity loan={loan} />
        </CardContent>
      )}
      {children && <CardFooter className="gap-2">{children}</CardFooter>}
    </Card>
  )
}
