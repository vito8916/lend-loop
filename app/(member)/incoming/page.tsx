import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { LoanListSkeleton } from "@/features/loans/loan-card"
import { IncomingRequests } from "@/features/loans/incoming-requests"
import { MemberGate } from "@/features/members/member-gate"

export const metadata: Metadata = { title: "Incoming requests" }

export default function Page() {
  return (
    <>
      <PageHeader
        title="Incoming requests"
        description="Neighbors who want to borrow your tools."
      />
      <MemberGate fallback={<LoanListSkeleton />}>
        <IncomingRequests />
      </MemberGate>
    </>
  )
}
