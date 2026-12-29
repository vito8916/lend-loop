import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"
import { DateLeaf } from "@/features/loans/date-leaf"
import {
  LoanActivity,
  LoanStatusBadge,
  loanTile,
  type Loan,
} from "@/features/loans/loan-status"

export function LoanCard({
  loan,
  people,
  children,
}: {
  loan: Loan
  people: string
  children?: ReactNode
}) {
  const tile = loanTile(loan)
  return (
    <Card className="gap-3 p-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex gap-1">
        <DateLeaf date={loan.startDate} label="First day" className={tile} />
        <DateLeaf date={loan.endDate} label="Last day" className={tile} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="min-w-0 font-semibold wrap-break-word">
            {loan.toolName}
          </h3>
          <LoanStatusBadge loan={loan} />
        </div>
        <p>{people}</p>
        {loan.activity.length > 0 && <LoanActivity loan={loan} />}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </Card>
  )
}
