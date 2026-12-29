"use client"

import { useMutation, useQuery } from "convex/react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"
import { LoanCard } from "@/features/loans/loan-card"
import { LoanGroups } from "@/features/loans/loan-groups"
import type { Loan } from "@/features/loans/loan-status"
import { useAction } from "@/hooks/use-action"

function LenderActions({ loan }: { loan: Loan }) {
  const approve = useMutation(api.loans.approve)
  const decline = useMutation(api.loans.decline)
  const markReturned = useMutation(api.loans.markReturned)
  const { pending, run } = useAction()
  const target = { loanId: loan.id }

  if (loan.status === "requested") {
    return (
      <>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => run(() => approve(target), "Request approved")}
        >
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => decline(target), "Request declined")}
        >
          Decline
        </Button>
      </>
    )
  }
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => run(() => markReturned(target), "Marked as returned")}
    >
      Mark as returned
    </Button>
  )
}

export function IncomingRequests() {
  const loans = useQuery(api.loans.listIncoming)
  return (
    <>
      <PageHeader
        title="Incoming requests"
        description="Neighbors who want to borrow your tools."
      />
      {!loans ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyList
          title="No incoming requests"
          description="You’ll get a notification when someone asks."
        />
      ) : (
        <LoanGroups
          loans={loans}
          titles={{
            waiting: "Needs your answer",
            active: "Approved",
            past: "Past",
          }}
        >
          {(loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              people={`For ${loan.borrowerName}`}
            >
              {(loan.status === "requested" || loan.status === "approved") && (
                <LenderActions loan={loan} />
              )}
            </LoanCard>
          )}
        </LoanGroups>
      )}
    </>
  )
}
