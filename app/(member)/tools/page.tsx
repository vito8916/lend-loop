import { Suspense } from "react"
import type { Metadata } from "next"

import { ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { MemberGate } from "@/features/members/member-gate"
import { ToolBrowser } from "@/features/tools/tool-browser"

export const metadata: Metadata = { title: "Tools" }

export default function Page() {
  return (
    <>
      <PageHeader
        title="Tools"
        description="Everything your neighbors share."
      />
      {/* The category comes from the URL, which isn't known at build time. */}
      <Suspense fallback={<ListSkeleton />}>
        <MemberGate>
          <ToolBrowser />
        </MemberGate>
      </Suspense>
    </>
  )
}
