import type { Metadata } from "next"

import { isCategory } from "@/features/tools/labels"
import { ToolBrowser } from "@/features/tools/tool-browser"

export const metadata: Metadata = { title: "Tools" }

export default async function Page({ searchParams }: PageProps<"/tools">) {
  const { category } = await searchParams
  return <ToolBrowser initialCategory={isCategory(category) ? category : ""} />
}
