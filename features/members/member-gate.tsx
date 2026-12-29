"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { api } from "@/convex/_generated/api"

const RELOAD_HINT = "Reload the page, or sign out and sign in again."

const ProfileErrorContext = createContext<string | undefined>(undefined)

/** Creates or refreshes the member's profile once Convex has verified them. */
export function MemberProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth()
  const ensureCurrent = useMutation(api.users.ensureCurrent)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!isAuthenticated) return
    ensureCurrent().catch((cause) =>
      setError(cause instanceof ConvexError ? String(cause.data) : RELOAD_HINT)
    )
  }, [isAuthenticated, ensureCurrent])

  return <ProfileErrorContext value={error}>{children}</ProfileErrorContext>
}

/**
 * Holds back member data until the profile exists. Use it inside a page, not in
 * a layout: the rest of the page can then be prerendered and shown at once.
 */
export function MemberGate({
  fallback,
  children,
}: {
  /** Should match what `children` shows while it loads. */
  fallback: ReactNode
  children: ReactNode
}) {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const member = useQuery(api.users.current)
  const error = useContext(ProfileErrorContext)

  if (member && !error) return children
  if (error || (!isLoading && !isAuthenticated)) {
    return (
      <Alert variant="destructive">
        <AlertTitle>We couldn’t verify your session</AlertTitle>
        <AlertDescription>{error ?? RELOAD_HINT}</AlertDescription>
      </Alert>
    )
  }
  return fallback
}
