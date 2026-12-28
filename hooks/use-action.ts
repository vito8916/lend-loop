"use client"

import { useState } from "react"
import { ConvexError } from "convex/values"

import { toast } from "@/components/ui/toast"

/**
 * Runs a mutation, tracks its pending state and reports the result in a toast.
 * Dialog forms pass `inlineErrors` and render `error` themselves, because a
 * toast would be hidden behind the dialog's overlay.
 */
export function useAction({ inlineErrors = false } = {}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  async function run(action: () => Promise<unknown>, success: string) {
    setPending(true)
    setError(undefined)
    try {
      await action()
      toast.add({ type: "success", title: success })
      return true
    } catch (cause) {
      const message =
        cause instanceof ConvexError
          ? String(cause.data)
          : "Something went wrong. Please try again."
      if (inlineErrors) setError(message)
      else toast.add({ type: "error", title: message })
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, error, run, clearError: () => setError(undefined) }
}
