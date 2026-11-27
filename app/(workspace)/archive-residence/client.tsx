"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, MoreHorizontal, RotateCcw } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/layout/data-table/datatable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { ResidenceDetailsView } from "@/app/(workspace)/residence/client"
import type { AccessRole, PageActionPermissions } from "@/lib/access-control"
import type { ResidenceRecord } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

export function ArchiveResidenceClient({
  residences: initialResidences,
  currentRole,
  permissions,
}: {
  residences: ResidenceRecord[]
  currentRole: AccessRole
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [residences, setResidences] = useState(initialResidences)
  const [selectedResidenceId, setSelectedResidenceId] = useState<string | null>(
    null
  )
  const [restoringId, setRestoringId] = useState<string | null>(null)

  useEffect(() => {
    setResidences(initialResidences)
  }, [initialResidences])

  const selectedResidence =
    residences.find((item) => item.id === selectedResidenceId) ?? null

  function refreshList() {
    router.refresh()
  }

  async function restoreResidence(id: string) {
    if (restoringId) return
    setRestoringId(id)
    try {
      await requestJson(
        "/api/residences",
        {
          method: "PATCH",
          body: JSON.stringify({
            id,
            action: "restore",
          }),
        },
        "Unable to restore residence."
      )
      refreshList()
    } finally {
      setRestoringId(null)
    }
  }

  const columns: ColumnDef<ResidenceRecord>[] = [
    {
      accessorKey: "registration_no",
      header: "DSHUD NCR Registration No.",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-primary">
          {row.original.registration_no}
        </span>
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.email || "—"}
        </span>
      ),
    },
    {
      id: "address",
      header: "Address (Blk / Lot / Street)",
      accessorFn: (r) =>
        [
          r.house_number ? `#${r.house_number}` : "",
          r.blk ? `Blk ${r.blk}` : "",
          r.lot ? `Lot ${r.lot}` : "",
          r.street,
        ]
          .filter(Boolean)
          .join(", "),
      cell: ({ row }) => {
        const parts = [
          row.original.house_number ? `#${row.original.house_number}` : "",
          row.original.blk ? `Blk ${row.original.blk}` : "",
          row.original.lot ? `Lot ${row.original.lot}` : "",
          row.original.street,
        ].filter(Boolean)
        return (
          <span className="text-xs text-muted-foreground">
            {parts.length ? parts.join(", ") : "—"}
          </span>
        )
      },
    },
    {
      accessorKey: "ownership",
      header: "Ownership",
      cell: ({ row }) => (
        <Badge variant="outline">{row.original.ownership}</Badge>
      ),
    },
    {
      id: "vehicles",
      header: "Residents Vehicle",
      accessorFn: (r) =>
        `2W: ${r.two_wheels}, 4W: ${r.four_wheels}, 8W: ${r.eight_wheels}`,
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge variant="secondary">2W: {row.original.two_wheels}</Badge>
          <Badge variant="secondary">4W: {row.original.four_wheels}</Badge>
          <Badge variant="secondary">8W: {row.original.eight_wheels}</Badge>
        </div>
      ),
    },
    {
      accessorKey: "deleted_by",
      header: "Archived by",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.deleted_by || row.original.added_by || "System"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: () => "Archived (is_deleted: 1)",
      cell: () => <Badge variant="secondary">Archived</Badge>,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${row.original.registration_no}`}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-full">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground">
                Menu
              </DropdownMenuLabel>
              {permissions.canView && (
                <DropdownMenuItem
                  onClick={() => setSelectedResidenceId(row.original.id)}
                >
                  <Eye /> View details
                </DropdownMenuItem>
              )}
              {permissions.canEdit && (
                <DropdownMenuItem
                  disabled={restoringId === row.original.id}
                  onClick={() => restoreResidence(row.original.id)}
                >
                  <RotateCcw />
                  {restoringId === row.original.id
                    ? "Restoring…"
                    : "Restore residence"}
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <>
      <DataTable
        label="archived residences"
        emptyMessage="No archived residences."
        data={residences}
        columns={columns}
        onRowClick={
          permissions.canView
            ? (row) => setSelectedResidenceId(row.id)
            : undefined
        }
      />

      {selectedResidence && permissions.canView && (
        <RecordSheet
          title="Archived Residence details"
          description="Complete DSHUD NCR residence registration, payment records, map location, and logs."
          onClose={() => setSelectedResidenceId(null)}
        >
          <ResidenceDetailsView
            residence={selectedResidence}
            currentRole={currentRole}
            permissions={permissions}
            onRefresh={refreshList}
          />
        </RecordSheet>
      )}
    </>
  )
}
