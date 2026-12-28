import type { ReactNode } from "react"

import { MemberGate } from "@/features/members/member-gate"
import { MemberHeader } from "@/features/members/member-header"

export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MemberHeader />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-8">
        <MemberGate>{children}</MemberGate>
      </main>
    </>
  )
}
