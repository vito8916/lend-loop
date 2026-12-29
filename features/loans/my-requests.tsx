"use client"

import { useMutation, useQuery } from "convex/react"

import { ConfirmButton } from "@/components/confirm-button"
import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { api } from "@/convex/_generated/api"
import { LoanCard } from "@/features/loans/loan-card"
import { LoanGroups } from "@/features/loans/loan-groups"
import { utcToday } from "@/lib/format"

export function MyRequests() {
  const loans = useQuery(api.loans.listMyRequests)
  const cancel = useMutation(api.loans.cancel)
  const today = utcToday()
  return (
    <>
      <PageHeader
        title="My requests"
        description="Tools you asked to borrow."
      />
      {!loans ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyList
          title="No requests yet"
          description="Find something you need under Tools."
        />
      ) : (
        <LoanGroups
          loans={loans}
          titles={{
            waiting: "Waiting for an answer",
            active: "Approved",
            past: "Past",
          }}
        >
          {(loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              people={`From ${loan.lenderName}`}
            >
              {(loan.status === "requested" ||
                (loan.status === "approved" && loan.startDate > today)) && (
                <ConfirmButton
                  label="Cancel request"
                  title={`Cancel your request for “${loan.toolName}”?`}
                  description="The owner will be notified."
                  success="Request cancelled"
                  onConfirm={() => cancel({ loanId: loan.id })}
                />
              )}
            </LoanCard>
          )}
        </LoanGroups>
      )}
    </>
  )
}
