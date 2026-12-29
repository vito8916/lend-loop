import { Suspense } from "react"
import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { ToolBrowser, ToolBrowserSkeleton } from "@/features/tools/tool-browser"

export const metadata: Metadata = { title: "Tools" }

export default function Page() {
  return (
    <>
      <PageHeader
        title="Tools"
        description="Everything your neighbors share."
      />
      {/* The category comes from the URL, which isn't known at build time. */}
      <Suspense fallback={<ToolBrowserSkeleton />}>
        <ToolBrowser />
      </Suspense>
    </>
  )
}
