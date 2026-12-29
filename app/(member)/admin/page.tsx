import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { AdminPanel, AdminSkeleton } from "@/features/admin/admin-panel"
import { MemberGate } from "@/features/members/member-gate"

export const metadata: Metadata = { title: "Admin" }

export default function Page() {
  return (
    <>
      <PageHeader title="Admin" description="Loans, listings and members." />
      <MemberGate fallback={<AdminSkeleton />}>
        <AdminPanel />
      </MemberGate>
    </>
  )
}
