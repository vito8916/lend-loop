"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/convex/_generated/api"

const RELOAD_HINT = "Reload the page, or sign out and sign in again."

/** Waits until Convex has verified the session and the member's profile exists. */
export function MemberGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const ensureCurrent = useMutation(api.users.ensureCurrent)
  const member = useQuery(api.users.current)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!isAuthenticated) return
    ensureCurrent().catch((cause) =>
      setError(cause instanceof ConvexError ? String(cause.data) : RELOAD_HINT)
    )
  }, [isAuthenticated, ensureCurrent])

  if (member && !error) return children
  if (error || (!isLoading && !isAuthenticated)) {
    return (
      <Alert variant="destructive">
        <AlertTitle>We couldn’t verify your session</AlertTitle>
        <AlertDescription>{error ?? RELOAD_HINT}</AlertDescription>
      </Alert>
    )
  }
  return (
    <div className="flex justify-center py-24">
      <Spinner />
    </div>
  )
}
