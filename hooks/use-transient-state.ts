import { useLayoutEffect, useState } from "react"

/**
 * State for dialogs and drawers. Next.js keeps recent pages mounted but hidden,
 * so without this reset a dialog would still be open when you come back.
 */
export function useTransientState<T>(initial: T) {
  const [state, setState] = useState(initial)
  const [resting] = useState(initial)
  useLayoutEffect(() => () => setState(resting), [resting])
  return [state, setState] as const
}
