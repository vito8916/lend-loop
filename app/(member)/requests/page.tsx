import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { LoanListSkeleton } from "@/features/loans/loan-card"
import { MyRequests } from "@/features/loans/my-requests"
import { MemberGate } from "@/features/members/member-gate"

export const metadata: Metadata = { title: "My requests" }

export default function Page() {
  return (
    <>
      <PageHeader
        title="My requests"
        description="Tools you asked to borrow."
      />
      <MemberGate fallback={<LoanListSkeleton />}>
        <MyRequests />
      </MemberGate>
    </>
  )
}
