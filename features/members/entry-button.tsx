"use client"

import { useAuth } from "@clerk/nextjs"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { MemberLink } from "@/features/members/member-link"

export function EntryButton({
  variant,
  size,
}: Pick<
  NonNullable<Parameters<typeof buttonVariants>[0]>,
  "variant" | "size"
>) {
  const { isSignedIn } = useAuth()
  return (
    <MemberLink href="/tools" className={cn(buttonVariants({ variant, size }))}>
      {isSignedIn ? "Open LendLoop" : "Sign in to lend or borrow"}
    </MemberLink>
  )
}
