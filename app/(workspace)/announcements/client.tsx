"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CirclePlus,
  Eye,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Power,
  Trash2,
} from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/layout/data-table/datatable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RecordSheet } from "@/components/workspace/record-sheet"
import type { PageActionPermissions } from "@/lib/access-control"
import type { AnnouncementRecord } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

const CATEGORIES = ["General", "Monthly Dues", "Community Event", "Urgent Notice"]

function AnnouncementFormDialog({
  title,
  initial,
  recordId,
  onClose,
  onSaved,
}: {
  title: string
  initial?: AnnouncementRecord
  recordId?: string
  onClose: () => void
  onSaved: () => void
}) {
  const [heading, setHeading] = useState(initial?.title ?? "")
  const [category, setCategory] = useState(initial?.category ?? "General")
  const [content, setContent] = useState(initial?.content ?? "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await requestJson(
        "/api/announcements",
        {
          method: recordId ? "PATCH" : "POST",
          body: JSON.stringify({
            ...(recordId ? { id: recordId } : {}),
            title: heading,
            category,
            content,
          }),
        },
        "Unable to save announcement."
      )
      onSaved()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save announcement."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={!busy} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Publish an HOA announcement visible on the dashboard for residents,
            collectors, and administrators.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ann-title">Title</Label>
            <Input
              id="ann-title"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="e.g. Monthly HOA General Assembly & Dues Reminder"
              disabled={busy}
              required
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="ann-category">Category</Label>
            <select
              id="ann-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={busy}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="ann-content">Announcement Content</Label>
            <textarea
              id="ann-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the full announcement details here…"
              className="min-h-36 w-full rounded-md border bg-background p-3 text-sm"
              disabled={busy}
              required
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : recordId ? "Save changes" : "Publish announcement"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AnnouncementsClient({
  announcements: initialAnnouncements,
  permissions,
}: {
  announcements: AnnouncementRecord[]
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [announcements, setAnnouncements] = useState(initialAnnouncements)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingItem, setEditingItem] = useState<AnnouncementRecord | null>(
    null
  )
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    setAnnouncements(initialAnnouncements)
  }, [initialAnnouncements])

  const selectedAnnouncement =
    announcements.find((item) => item.id === selectedId) ?? null

  function refreshList() {
    router.refresh()
  }

  async function toggleActive(item: AnnouncementRecord) {
    setBusyId(item.id)
    try {
      await requestJson(
        "/api/announcements",
        {
          method: "PATCH",
          body: JSON.stringify({ id: item.id, active: !item.active }),
        },
        "Unable to update announcement status."
      )
      refreshList()
    } finally {
      setBusyId(null)
    }
  }

  async function deleteAnnouncement(item: AnnouncementRecord) {
    setBusyId(item.id)
    try {
      await requestJson(
        "/api/announcements",
        {
          method: "DELETE",
          body: JSON.stringify({ id: item.id }),
        },
        "Unable to delete announcement."
      )
      refreshList()
    } finally {
      setBusyId(null)
    }
  }

  const columns: ColumnDef<AnnouncementRecord>[] = [
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm font-medium">
          <Megaphone className="size-4 shrink-0 text-primary" />
          <span>{row.original.title}</span>
        </div>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <Badge variant="outline">{row.original.category}</Badge>
      ),
    },
    {
      accessorKey: "content",
      header: "Summary",
      cell: ({ row }) => (
        <span className="line-clamp-2 max-w-md text-xs text-muted-foreground">
          {row.original.content}
        </span>
      ),
    },
    {
      accessorKey: "author_name",
      header: "Published by",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.author_name || "System"}
        </span>
      ),
    },
    {
      id: "date",
      header: "Date Published",
      accessorFn: (r) =>
        r.created_at
          ? new Date(r.created_at).toLocaleDateString("en-PH", {
              timeZone: "Asia/Manila",
              year: "numeric",
              month: "short",
              day: "2-digit",
            })
          : "—",
      cell: ({ row }) => (
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          {row.original.created_at
            ? new Date(row.original.created_at).toLocaleDateString("en-PH", {
                timeZone: "Asia/Manila",
                year: "numeric",
                month: "short",
                day: "2-digit",
              })
            : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (r) => (r.active ? "Active" : "Hidden"),
      cell: ({ row }) => (
        <Badge variant={row.original.active ? "default" : "secondary"}>
          {row.original.active ? "Active" : "Hidden"}
        </Badge>
      ),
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
              aria-label={`Actions for ${row.original.title}`}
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
                  onClick={() => setSelectedId(row.original.id)}
                >
                  <Eye /> View announcement
                </DropdownMenuItem>
              )}
              {permissions.canEdit && (
                <DropdownMenuItem
                  onClick={() => setEditingItem(row.original)}
                >
                  <Pencil /> Edit announcement
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            {(permissions.canEdit || permissions.canDelete) && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-muted-foreground">
                    Danger zone
                  </DropdownMenuLabel>
                  {permissions.canEdit && (
                    <DropdownMenuItem
                      disabled={busyId === row.original.id}
                      onClick={() => toggleActive(row.original)}
                    >
                      <Power />
                      {row.original.active ? "Set hidden" : "Set active"}
                    </DropdownMenuItem>
                  )}
                  {permissions.canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={busyId === row.original.id}
                      onClick={() => deleteAnnouncement(row.original)}
                    >
                      <Trash2 /> Delete announcement
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <>
      {permissions.canAdd && (
        <div className="flex justify-end">
          <Button onClick={() => setCreateOpen(true)}>
            <CirclePlus /> Create announcement
          </Button>
        </div>
      )}

      <DataTable
        label="announcements"
        emptyMessage="No announcements published yet."
        data={announcements}
        columns={columns}
        onRowClick={
          permissions.canView ? (row) => setSelectedId(row.id) : undefined
        }
      />

      {selectedAnnouncement && permissions.canView && (
        <RecordSheet
          title={selectedAnnouncement.title}
          description={`Published by ${selectedAnnouncement.author_name}`}
          onClose={() => setSelectedId(null)}
        >
          <div className="mb-4 grid gap-4 rounded-xl border p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{selectedAnnouncement.category}</Badge>
              <Badge
                variant={selectedAnnouncement.active ? "default" : "secondary"}
              >
                {selectedAnnouncement.active ? "Active" : "Hidden"}
              </Badge>
              {selectedAnnouncement.created_at > 0 && (
                <span className="text-xs text-muted-foreground">
                  {new Date(selectedAnnouncement.created_at).toLocaleString(
                    "en-PH",
                    {
                      timeZone: "Asia/Manila",
                      dateStyle: "long",
                      timeStyle: "short",
                    }
                  )}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {selectedAnnouncement.content}
            </p>
          </div>
        </RecordSheet>
      )}

      {createOpen && (
        <AnnouncementFormDialog
          title="Create announcement"
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false)
            refreshList()
          }}
        />
      )}

      {editingItem && (
        <AnnouncementFormDialog
          title="Edit announcement"
          recordId={editingItem.id}
          initial={editingItem}
          onClose={() => setEditingItem(null)}
          onSaved={() => {
            setEditingItem(null)
            refreshList()
          }}
        />
      )}
    </>
  )
}
