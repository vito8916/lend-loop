"use client"

import { useMutation, useQuery } from "convex/react"

import { ConfirmButton } from "@/components/confirm-button"
import { EmptyList, ListSkeleton } from "@/components/list-states"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/convex/_generated/api"
import { LoanCard } from "@/features/loans/loan-card"
import { CATEGORY_LABELS } from "@/features/tools/labels"
import { useAction } from "@/hooks/use-action"
import { timeAgo } from "@/lib/format"

function AllLoans() {
  const loans = useQuery(api.loans.listAll)
  if (!loans) return <ListSkeleton />
  if (loans.length === 0) {
    return (
      <EmptyList
        title="No loans yet"
        description="Requests will show up here."
      />
    )
  }
  return loans.map((loan) => (
    <LoanCard
      key={loan.id}
      loan={loan}
      people={`${loan.lenderName} to ${loan.borrowerName}`}
    />
  ))
}

function AllListings() {
  const tools = useQuery(api.tools.list, {})
  const remove = useMutation(api.tools.remove)
  if (!tools) return <ListSkeleton />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tool</TableHead>
          <TableHead className="hidden sm:table-cell">Category</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tools.map((tool) => (
          <TableRow key={tool.id}>
            <TableCell>{tool.name}</TableCell>
            <TableCell className="hidden sm:table-cell">
              {CATEGORY_LABELS[tool.category]}
            </TableCell>
            <TableCell>{tool.ownerName}</TableCell>
            <TableCell className="text-right">
              <ConfirmButton
                label="Remove"
                title={`Remove “${tool.name}”?`}
                description="Pending requests will be declined. A loan in progress stays open until the tool is returned."
                success="Listing removed"
                onConfirm={() => remove({ toolId: tool.id })}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Members() {
  const members = useQuery(api.users.listForAdmin)
  const setTrusted = useMutation(api.users.setTrustedLender)
  const { pending, run } = useAction()
  if (!members) return <ListSkeleton />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.id}>
            <TableCell>{member.name}</TableCell>
            <TableCell>
              <div className="flex gap-2">
                {member.role === "admin" && <Badge>Admin</Badge>}
                {member.trustedLender && (
                  <Badge variant="outline">Trusted Lender</Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="text-right">
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  run(
                    () =>
                      setTrusted({
                        userId: member.id,
                        trusted: !member.trustedLender,
                      }),
                    member.trustedLender
                      ? "Trusted status removed"
                      : "Marked as Trusted Lender"
                  )
                }
              >
                {member.trustedLender ? "Remove trust" : "Mark as trusted"}
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function AutomationFailures() {
  const failures = useQuery(api.automation.listFailures)
  if (!failures) return <ListSkeleton />
  if (failures.length === 0) {
    return (
      <EmptyList
        title="No failures"
        description="Failed notifications and n8n runs are listed here."
      />
    )
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Source</TableHead>
          <TableHead>Error</TableHead>
          <TableHead>When</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {failures.map((failure) => (
          <TableRow key={failure.id}>
            <TableCell>{failure.source}</TableCell>
            <TableCell className="whitespace-normal">
              {failure.message}
            </TableCell>
            <TableCell>{timeAgo(failure.at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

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
        <TabsList>
          <TabsTrigger value="loans">Loans</TabsTrigger>
          <TabsTrigger value="listings">Listings</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="failures">Failures</TabsTrigger>
        </TabsList>
        <TabsContent value="loans" className="flex flex-col gap-4">
          <AllLoans />
        </TabsContent>
        <TabsContent value="listings">
          <AllListings />
        </TabsContent>
        <TabsContent value="members">
          <Members />
        </TabsContent>
        <TabsContent value="failures">
          <AutomationFailures />
        </TabsContent>
      </Tabs>
    </>
  )
}
