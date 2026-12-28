"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "convex/react"
import { BadgeCheckIcon } from "lucide-react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { api } from "@/convex/_generated/api"
import { RequestToolDialog } from "@/features/loans/request-tool-dialog"
import { CATEGORY_LABELS, type Category } from "@/features/tools/labels"
import { ToolCard } from "@/features/tools/tool-card"

export function ToolBrowser() {
  const [category, setCategory] = useState<Category | "">("")
  const tools = useQuery(api.tools.list, category ? { category } : {})
  return (
    <>
      <PageHeader title="Tools" description="Everything your neighbors share.">
        <NativeSelect
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value as Category | "")}
        >
          <NativeSelectOption value="">All categories</NativeSelectOption>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </PageHeader>
      {!tools ? (
        <ListSkeleton />
      ) : tools.length === 0 ? (
        <EmptyList
          title="No tools here yet"
          description="Try another category, or list a tool of your own."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              owner={
                <p className="mt-auto flex flex-wrap items-center gap-2 text-muted-foreground">
                  {tool.isMine ? "Listed by you" : `From ${tool.ownerName}`}
                  {tool.trustedLender && (
                    <Badge variant="outline">
                      <BadgeCheckIcon data-icon="inline-start" />
                      Trusted Lender
                    </Badge>
                  )}
                </p>
              }
            >
              {tool.isMine ? (
                <Link
                  href="/listings"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Manage listing
                </Link>
              ) : (
                <RequestToolDialog tool={tool} />
              )}
            </ToolCard>
          ))}
        </div>
      )}
    </>
  )
}
