"use client"

import Link from "next/link"
import { SignInButton, useAuth } from "@clerk/nextjs"

import { Button, buttonVariants } from "@/components/ui/button"

export function EntryButton() {
  const { isLoaded, isSignedIn } = useAuth()
  if (isSignedIn) {
    return (
      <Link href="/tools" className={buttonVariants({ size: "lg" })}>
        Browse tools
      </Link>
    )
  }
  return (
    <SignInButton mode="modal" forceRedirectUrl="/tools">
      <Button size="lg" disabled={!isLoaded}>
        Sign in to lend or borrow
      </Button>
    </SignInButton>
  )
}
