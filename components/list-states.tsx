import type { ReactNode } from "react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

/** Announces loading once. The placeholders inside are only visual. */
export function Loading({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div role="status" aria-label="Loading" className={className}>
      {children}
    </div>
  )
}

export function EmptyList({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  )
}
