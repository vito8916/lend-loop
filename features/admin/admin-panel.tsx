"use client"

import { useQuery } from "convex/react"

import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/convex/_generated/api"
import { FailuresTable } from "@/features/admin/failures-table"
import { ListingsTable } from "@/features/admin/listings-table"
import { LoansTable } from "@/features/admin/loans-table"
import { MembersTable } from "@/features/admin/members-table"

export function AdminPanel() {
  const member = useQuery(api.users.current)
  if (!member) return <ListSkeleton />
  // Hides the page from members. The queries below also check permissions.
  if (member.role !== "admin") {
    return (
      <EmptyList
        title="Admins only"
        description="You don’t have access to this page."
      />
    )
  }
  return (
    <>
      <PageHeader title="Admin" description="Loans, listings and members." />
      <Tabs defaultValue="loans" className="gap-4">
        <TabsList variant="line" className="w-full justify-start border-b">
          <TabsTrigger className="flex-none px-3" value="loans">
            Loans
          </TabsTrigger>
          <TabsTrigger className="flex-none px-3" value="listings">
            Listings
          </TabsTrigger>
          <TabsTrigger className="flex-none px-3" value="members">
            Members
          </TabsTrigger>
          <TabsTrigger className="flex-none px-3" value="failures">
            Failures
          </TabsTrigger>
        </TabsList>
        <TabsContent value="loans">
          <LoansTable />
        </TabsContent>
        <TabsContent value="listings">
          <ListingsTable />
        </TabsContent>
        <TabsContent value="members">
          <MembersTable />
        </TabsContent>
        <TabsContent value="failures">
          <FailuresTable />
        </TabsContent>
      </Tabs>
    </>
  )
}
