import { useId, type ReactNode } from "react"

import type { Loan } from "@/features/loans/loan-status"

type Stage = "waiting" | "active" | "past"

function stageOf(loan: Loan): Stage {
  if (loan.status === "requested") return "waiting"
  return loan.status === "approved" ? "active" : "past"
}

/** Splits loans by what still has to happen, so open ones come first. */
export function LoanGroups({
  loans,
  titles,
  children,
}: {
  loans: Loan[]
  titles: Record<Stage, string>
  children: (loan: Loan) => ReactNode
}) {
  // Both loan pages can be in the document at once, one of them hidden.
  const id = useId()
  return (["waiting", "active", "past"] as const).map((stage) => {
    const group = loans.filter((loan) => stageOf(loan) === stage)
    if (group.length === 0) return null
    return (
      <section
        key={stage}
        aria-labelledby={`${id}-${stage}`}
        className="flex flex-col gap-3"
      >
        <h2 id={`${id}-${stage}`} className="font-semibold">
          {titles[stage]}
        </h2>
        {group.map(children)}
      </section>
    )
  })
}
