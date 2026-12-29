"use client"

import { useState } from "react"
import Link from "next/link"
import { cn } from "cn"
import { useQuery } from "convex/react"
import { BadgeCheckIcon } from "lucide-react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"
import { RequestToolDialog } from "@/features/loans/request-tool-dialog"
import { MemberPhoto } from "@/features/members/member-photo"
import { CategoryFilter } from "@/features/tools/category-filter"
import type { Category } from "@/features/tools/labels"
import { ToolCard } from "@/features/tools/tool-card"

export function ToolBrowser({
  initialCategory,
}: {
  initialCategory: Category | ""
}) {
  const [category, setCategory] = useState(initialCategory)
  const tools = useQuery(api.tools.list, category ? { category } : {})
  return (
    <>
      <PageHeader
        title="Tools"
        description="Everything your neighbors share."
      />
      <CategoryFilter value={category} onChange={setCategory} />
      {!tools ? (
        <ListSkeleton />
      ) : tools.length === 0 ? (
        <EmptyList
          title="No tools here yet"
          description="Try another category, or list a tool of your own."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              owner={
                <>
                  <MemberPhoto
                    member={{
                      name: tool.ownerName,
                      pictureUrl: tool.ownerPictureUrl,
                    }}
                    className="size-6 rounded-sm text-xs"
                  />
                  <span className="truncate">
                    {tool.isMine ? "Listed by you" : tool.ownerName}
                  </span>
                  {tool.trustedLender && (
                    <BadgeCheckIcon
                      role="img"
                      aria-label="Trusted Lender"
                      className="size-4 shrink-0 text-primary"
                    />
                  )}
                </>
              }
            >
              {tool.isMine ? (
                <Link
                  href="/listings"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" })
                  )}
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
