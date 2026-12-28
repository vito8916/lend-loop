"use client"

import { useMutation, useQuery } from "convex/react"

import { ConfirmButton } from "@/components/confirm-button"
import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { api } from "@/convex/_generated/api"
import { ToolCard } from "@/features/tools/tool-card"
import { ToolFormDialog } from "@/features/tools/tool-form-dialog"

export function MyListings() {
  const tools = useQuery(api.tools.listMine)
  const remove = useMutation(api.tools.remove)
  return (
    <>
      <PageHeader title="My listings" description="Tools you lend out.">
        <ToolFormDialog />
      </PageHeader>
      {!tools ? (
        <ListSkeleton />
      ) : tools.length === 0 ? (
        <EmptyList
          title="You haven’t listed any tools"
          description="That drill you use twice a year? A neighbor needs it."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool}>
              <ToolFormDialog tool={tool} />
              <ConfirmButton
                label="Delete"
                title={`Delete “${tool.name}”?`}
                description="Pending requests for it will be declined."
                success="Listing deleted"
                onConfirm={() => remove({ toolId: tool.id })}
              />
            </ToolCard>
          ))}
        </div>
      )}
    </>
  )
}
