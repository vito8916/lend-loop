import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { MemberGate } from "@/features/members/member-gate"
import { MyListings } from "@/features/tools/my-listings"
import { ToolGridSkeleton } from "@/features/tools/tool-card"
import { ToolFormDrawer } from "@/features/tools/tool-form-drawer"

export const metadata: Metadata = { title: "My listings" }

export default function Page() {
  return (
    <>
      <PageHeader title="My listings" description="Tools you lend out.">
        <ToolFormDrawer />
      </PageHeader>
      <MemberGate fallback={<ToolGridSkeleton page="mine" />}>
        <MyListings />
      </MemberGate>
    </>
  )
}
