"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { SignInButton, useAuth } from "@clerk/nextjs"

/** Opens a member page, asking signed-out visitors to sign in first. */
export function MemberLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  const { isLoaded, isSignedIn } = useAuth()
  if (isSignedIn) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <SignInButton
      mode="modal"
      forceRedirectUrl={href}
      signUpForceRedirectUrl={href}
    >
      <button type="button" disabled={!isLoaded} className={className}>
        {children}
      </button>
    </SignInButton>
  )
}
