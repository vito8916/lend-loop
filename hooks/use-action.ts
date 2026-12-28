"use client"

import { useState } from "react"
import { ConvexError } from "convex/values"

import { toast } from "@/components/ui/toast"

/** Only messages the backend wrote for people are shown as they are. */
export function errorMessage(cause: unknown) {
  return cause instanceof ConvexError
    ? String(cause.data)
    : "Something went wrong. Please try again."
}

/** Runs a mutation from a button and reports the result in a toast. */
export function useAction() {
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<unknown>, success: string) {
    setPending(true)
    try {
      await action()
      toast.add({ type: "success", title: success })
    } catch (cause) {
      toast.add({ type: "error", title: errorMessage(cause) })
    } finally {
      setPending(false)
    }
  }

  return { pending, run }
}
