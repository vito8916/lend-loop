"use client"

import { useAuth } from "@clerk/nextjs"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MemberLink } from "@/features/members/member-link"

export function EntryButton({
  variant,
  size,
}: Pick<
  NonNullable<Parameters<typeof buttonVariants>[0]>,
  "variant" | "size"
>) {
  const { isLoaded, isSignedIn } = useAuth()
  const className = cn(buttonVariants({ variant, size }))

  // The page is prerendered, so nobody is known to be signed in or out yet.
  // Hold the space instead of guessing and swapping the label.
  if (!isLoaded) {
    return (
      <Skeleton aria-hidden="true">
        <span className={cn(className, "invisible")}>Open LendLoop</span>
      </Skeleton>
    )
  }
  return (
    <MemberLink href="/tools" className={className}>
      {isSignedIn ? "Open LendLoop" : "Sign in to lend or borrow"}
    </MemberLink>
  )
}
