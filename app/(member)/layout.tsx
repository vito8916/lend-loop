import type { ReactNode } from "react"

import { MemberProvider } from "@/features/members/member-gate"
import { MemberNav } from "@/features/members/member-nav"

export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <MemberProvider>
      <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
        <MemberNav />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-28 md:px-8 md:pb-12">
          {children}
        </main>
      </div>
    </MemberProvider>
  )
}
