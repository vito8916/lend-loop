"use client"

import { useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { cn } from "cn"
import { useQuery } from "convex/react"
import { SearchIcon } from "lucide-react"

import { EmptyList } from "@/components/list-states"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/convex/_generated/api"
import { MemberLink } from "@/features/members/member-link"
import { CategoryFilter } from "@/features/tools/category-filter"
import type { Category } from "@/features/tools/labels"
import { PublicToolCard, ToolGridSkeleton } from "@/features/tools/tool-card"

const PAGE_SIZE = 12

/** Shows names and categories only: the public query returns nothing else. */
export function PublicCatalog() {
  const { isLoaded, isSignedIn } = useAuth()
  const tools = useQuery(api.tools.listPublic)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Category | "">("")
  const [limit, setLimit] = useState(PAGE_SIZE)

  if (tools?.length === 0) {
    return (
      <EmptyList
        title="No tools available right now"
        description="Sign in to be the first to share one."
      />
    )
  }

  const categories = new Set(tools?.map((tool) => tool.category))
  // The list is live, so the last tool of a chosen category can disappear.
  const category = selected && categories.has(selected) ? selected : ""
  const term = search.trim().toLowerCase()
  const matches = (tools ?? []).filter(
    (tool) =>
      (!category || tool.category === category) &&
      tool.name.toLowerCase().includes(term)
  )

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Available now
          </h2>
          <p className={cn("text-muted-foreground", !isLoaded && "invisible")}>
            {isSignedIn
              ? "Pick a tool to see its photo, owner and dates."
              : "Sign in to see photos, owners and dates."}
          </p>
        </div>
        <InputGroup className="sm:w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="Search tools"
            placeholder="Search tools"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
      </div>
      {tools ? (
        <CategoryFilter
          value={category}
          onChange={setSelected}
          categories={categories}
        />
      ) : (
        <div className="flex h-10 items-center gap-5 border-b px-2.5">
          <Skeleton className="h-4 w-6" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
      )}
      {!tools ? (
        <ToolGridSkeleton page="public" />
      ) : matches.length === 0 ? (
        <EmptyList
          title="No tools match your search"
          description="Try another word or category."
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {matches.slice(0, limit).map((tool, index) => (
            <li key={index}>
              <PublicToolCard tool={tool}>
                <MemberLink
                  href={`/tools?category=${tool.category}`}
                  className={cn(buttonVariants({ size: "sm" }))}
                >
                  Request to borrow
                </MemberLink>
              </PublicToolCard>
            </li>
          ))}
        </ul>
      )}
      {matches.length > limit && (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          Show more tools
        </Button>
      )}
    </>
  )
}
