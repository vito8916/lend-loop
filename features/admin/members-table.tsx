"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { BadgeCheckIcon, ShieldIcon } from "lucide-react"

import {
  buttonCellSkeleton,
  photoCellSkeleton,
} from "@/components/data-table/cell-skeletons"
import { DataTable } from "@/components/data-table/data-table"
import type { Features } from "@/components/data-table/features"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/convex/_generated/api"
import { MemberPhoto } from "@/features/members/member-photo"
import { useAction } from "@/hooks/use-action"

type Member = FunctionReturnType<typeof api.users.listForAdmin>[number]

function TrustButton({ member }: { member: Member }) {
  const setTrusted = useMutation(api.users.setTrustedLender)
  const { pending, run } = useAction()
  const trusted = !member.trustedLender
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        run(
          () => setTrusted({ userId: member.id, trusted }),
          trusted ? "Marked as Trusted Lender" : "Trusted status removed"
        )
      }
    >
      {trusted ? "Mark as trusted" : "Remove trust"}
    </Button>
  )
}

const helper = createColumnHelper<Features, Member>()
const columns = helper.columns([
  helper.accessor("name", {
    header: "Name",
    meta: { skeleton: photoCellSkeleton },
    enableHiding: false,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <MemberPhoto member={row.original} className="size-10 rounded-md" />
        <span className="max-w-56 truncate font-medium">
          {row.original.name}
        </span>
      </div>
    ),
  }),
  helper.accessor((member) => (member.role === "admin" ? "Admin" : "Member"), {
    id: "role",
    header: "Role",
    meta: { filter: ShieldIcon },
  }),
  helper.accessor(
    (member) => (member.trustedLender ? "Trusted Lender" : "Not trusted"),
    {
      id: "trust",
      header: "Trust",
      meta: { filter: BadgeCheckIcon },
      cell: ({ row, getValue }) =>
        row.original.trustedLender ? (
          <Badge variant="outline">{getValue()}</Badge>
        ) : (
          <span className="text-muted-foreground">{getValue()}</span>
        ),
    }
  ),
  helper.display({
    id: "actions",
    header: "Actions",
    enableHiding: false,
    meta: { skeleton: buttonCellSkeleton },
    cell: ({ row }) => <TrustButton member={row.original} />,
  }),
])

export function MembersTable() {
  const members = useQuery(api.users.listForAdmin)
  return (
    <DataTable columns={columns} data={members} searchLabel="Search members" />
  )
}
