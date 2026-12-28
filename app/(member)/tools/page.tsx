import type { Metadata } from "next"

import { ToolBrowser } from "@/features/tools/tool-browser"

export const metadata: Metadata = { title: "Tools" }

export default function Page() {
  return <ToolBrowser />
}
