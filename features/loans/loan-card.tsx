import type { ReactNode } from "react"

import { Loading } from "@/components/list-states"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { DateLeaf } from "@/features/loans/date-leaf"
import {
  LoanActivity,
  LoanStatusBadge,
  loanTile,
  type Loan,
} from "@/features/loans/loan-status"

/** The card's layout, also used by its loading placeholder. */
function CardFrame({
  dates,
  heading,
  details,
  actions,
}: Record<"dates" | "heading" | "details", ReactNode> & {
  actions?: ReactNode
}) {
  return (
    <Card className="gap-3 p-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex gap-1">{dates}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {heading}
        </div>
        {details}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </Card>
  )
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
  const tile = loanTile(loan)
  return (
    <CardFrame
      dates={
        <>
          <DateLeaf date={loan.startDate} label="First day" className={tile} />
          <DateLeaf date={loan.endDate} label="Last day" className={tile} />
        </>
      }
      heading={
        <>
          <h3 className="min-w-0 font-semibold wrap-break-word">
            {loan.toolName}
          </h3>
          <LoanStatusBadge loan={loan} />
        </>
      }
      details={
        <>
          <p>{people}</p>
          {loan.activity.length > 0 && <LoanActivity loan={loan} />}
        </>
      }
      actions={children}
    />
  )
}

export function LoanListSkeleton() {
  return (
    <Loading className="flex flex-col gap-3">
      <Skeleton className="my-1 h-4 w-28" />
      {[0, 1, 2].map((key) => (
        <CardFrame
          key={key}
          dates={
            <>
              <Skeleton className="h-13.25 w-12" />
              <Skeleton className="h-13.25 w-12" />
            </>
          }
          heading={
            <>
              <Skeleton className="my-0.5 h-4 w-32" />
              <Skeleton className="h-5 w-20" />
            </>
          }
          details={
            <>
              <Skeleton className="my-0.5 h-4 w-28" />
              <Skeleton className="my-0.5 h-4 w-44" />
            </>
          }
          actions={<Skeleton className="h-8 w-28" />}
        />
      ))}
    </Loading>
  )
}
