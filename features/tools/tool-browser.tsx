"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { cn } from "cn"
import { useQuery } from "convex/react"
import { BadgeCheckIcon } from "lucide-react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { buttonVariants } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"
import { RequestToolDialog } from "@/features/loans/request-tool-dialog"
import { MemberPhoto } from "@/features/members/member-photo"
import { CategoryFilter } from "@/features/tools/category-filter"
import { isCategory, type Category } from "@/features/tools/labels"
import { ToolCard } from "@/features/tools/tool-card"

/** Kept in the URL, so links can open a category and a reload keeps it. */
function selectCategory(category: Category | "") {
  const url = category ? `/tools?category=${category}` : "/tools"
  window.history.replaceState(null, "", url)
}

export function ToolBrowser() {
  const param = useSearchParams().get("category")
  const category = isCategory(param) ? param : ""
  const tools = useQuery(api.tools.list, category ? { category } : {})
  return (
    <>
      <CategoryFilter value={category} onChange={selectCategory} />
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
