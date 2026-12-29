"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { cn } from "cn"
import { useQuery } from "convex/react"
import { BadgeCheckIcon } from "lucide-react"

import { EmptyList } from "@/components/list-states"
import { buttonVariants } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"
import { RequestToolDialog } from "@/features/loans/request-tool-dialog"
import { MemberGate } from "@/features/members/member-gate"
import { MemberPhoto } from "@/features/members/member-photo"
import { CategoryFilter } from "@/features/tools/category-filter"
import { isCategory, type Category } from "@/features/tools/labels"
import {
  ToolCard,
  ToolGrid,
  ToolGridSkeleton,
} from "@/features/tools/tool-card"

/** Kept in the URL, so links can open a category and a reload keeps it. */
function selectCategory(category: Category | "") {
  const url = category ? `/tools?category=${category}` : "/tools"
  window.history.replaceState(null, "", url)
}

export function ToolBrowser() {
  const param = useSearchParams().get("category")
  const category = isCategory(param) ? param : ""
  return (
    <>
      <CategoryFilter value={category} onChange={selectCategory} />
      <MemberGate fallback={<ToolGridSkeleton page="browse" />}>
        <ToolResults category={category} />
      </MemberGate>
    </>
  )
}

/** The prerendered page doesn't know the category in the URL yet. */
export function ToolBrowserSkeleton() {
  return (
    <>
      <div inert>
        <CategoryFilter />
      </div>
      <ToolGridSkeleton page="browse" />
    </>
  )
}

function ToolResults({ category }: { category: Category | "" }) {
  const tools = useQuery(api.tools.list, category ? { category } : {})
  if (!tools) return <ToolGridSkeleton page="browse" />
  if (tools.length === 0) {
    return (
      <EmptyList
        title="No tools here yet"
        description="Try another category, or list a tool of your own."
      />
    )
  }
  return (
    <ToolGrid>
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
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Manage listing
            </Link>
          ) : (
            <RequestToolDialog tool={tool} />
          )}
        </ToolCard>
      ))}
    </ToolGrid>
  )
}
