"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CirclePlus,
  Eye,
  EyeOff,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Power,
  Trash2,
} from "lucide-react"
import { Avatar } from "@/components/workspace/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { requestJson } from "@/services/api-client"
import {
  ACCESS_ROLES,
  type AccessRole,
  type PageActionPermissions,
} from "@/lib/access-control"
import type { Person } from "@/lib/workspace"
import { DataTable } from "@/components/layout/data-table/datatable"
import { type ColumnDef } from "@tanstack/react-table"
import { ChangePasswordDialog } from "@/components/workspace/change-password-dialog"
import { PersonDetails } from "@/components/workspace/person-details"
import { RecordSheet } from "@/components/workspace/record-sheet"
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
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const USERNAME_PATTERN = "^[A-Za-z0-9._\\-]+$"
const ROLE_TABS = [1, 2, 3, 4] as AccessRole[]

function AccountActions({
  person,
  currentUserId,
  currentRole,
  permissions,
  onRefresh,
}: {
  person: Person
  currentUserId: string
  currentRole: AccessRole
  permissions: PageActionPermissions
  onRefresh: () => void
}) {
  const [view, setView] = useState(false)
  const [password, setPassword] = useState(false)
  const [edit, setEdit] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState("")

  const isSelf = person.id === currentUserId
  const isProtectedRoot = person.role === 1 && currentRole !== 1

  const canView = permissions.canView
  const canEdit = permissions.canEdit && !isProtectedRoot
  const canDelete = permissions.canDelete && !isSelf && !isProtectedRoot

  if (!canView && !canEdit && !canDelete) {
    return <span className="text-xs text-muted-foreground">—</span>
  }

  async function toggleStatus() {
    setBusy(true)
    setActionError("")
    try {
      await requestJson(
        "/api/accounts",
        {
          method: "PATCH",
          body: JSON.stringify({ id: person.id, active: !person.active }),
        },
        "Unable to update account."
      )
      onRefresh()
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to update account."
      )
    } finally {
      setBusy(false)
    }
  }

  async function deleteAccount() {
    setBusy(true)
    setActionError("")
    try {
      await requestJson(
        "/api/accounts",
        {
          method: "DELETE",
          body: JSON.stringify({ id: person.id }),
        },
        "Unable to delete account."
      )
      setConfirmDelete(false)
      onRefresh()
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to delete account."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${person.name}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canView && (
            <DropdownMenuItem onClick={() => setView(true)}>
              <Eye /> View details
            </DropdownMenuItem>
          )}
          {canEdit && (
            <DropdownMenuItem onClick={() => setEdit(true)}>
              <Pencil /> Edit details
            </DropdownMenuItem>
          )}
          {canEdit && (
            <DropdownMenuItem onClick={() => setPassword(true)}>
              <KeyRound /> Change password
            </DropdownMenuItem>
          )}
          {canEdit && !isSelf && (
            <DropdownMenuItem disabled={busy} onClick={toggleStatus}>
              <Power /> {person.active ? "Set inactive" : "Set active"}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 /> Delete account
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {actionError && (
        <Dialog open onOpenChange={() => setActionError("")}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Action failed</DialogTitle>
              <DialogDescription>{actionError}</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end">
              <Button onClick={() => setActionError("")}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {view && (
        <RecordSheet
          title="Account details"
          description="Review this account's information and access level."
          onClose={() => setView(false)}
        >
          <PersonDetails person={person} />
        </RecordSheet>
      )}

      {password && (
        <ChangePasswordDialog
          person={person}
          onClose={() => setPassword(false)}
        />
      )}

      {edit && (
        <EditAccountDialog
          person={person}
          currentUserId={currentUserId}
          currentRole={currentRole}
          onClose={() => setEdit(false)}
          onSaved={() => {
            setEdit(false)
            onRefresh()
          }}
        />
      )}

      {confirmDelete && (
        <Dialog
          open
          onOpenChange={(open) => !open && !busy && setConfirmDelete(false)}
        >
          <DialogContent showCloseButton={!busy} className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete account</DialogTitle>
              <DialogDescription>
                Are you sure you want to permanently delete{" "}
                <span className="font-medium text-foreground">
                  {person.name}
                </span>{" "}
                ({person.email})?
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={deleteAccount}
              >
                {busy ? "Deleting…" : "Delete account"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

function EditAccountDialog({
  person,
  currentUserId,
  currentRole,
  onClose,
  onSaved,
}: {
  person: Person
  currentUserId: string
  currentRole: AccessRole
  onClose: () => void
  onSaved: () => void
}) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const isSelf = person.id === currentUserId

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    const formData = new FormData(event.currentTarget)
    try {
      await requestJson(
        "/api/accounts",
        {
          method: "PATCH",
          body: JSON.stringify({
            id: person.id,
            name: String(formData.get("name") ?? ""),
            email: String(formData.get("email") ?? ""),
            username: String(formData.get("username") ?? ""),
            role: Number(formData.get("role") ?? person.role),
          }),
        },
        "Unable to update account."
      )
      onSaved()
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update account."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={!busy} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit account</DialogTitle>
          <DialogDescription>
            Update the account name, email, username, or access role.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="edit-name">Full name</Label>
            <Input
              id="edit-name"
              name="name"
              defaultValue={person.name}
              disabled={busy}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-email">Email</Label>
            <Input
              id="edit-email"
              name="email"
              type="email"
              defaultValue={person.email}
              disabled={busy}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-username">Username</Label>
            <Input
              id="edit-username"
              name="username"
              defaultValue={person.username}
              minLength={3}
              maxLength={80}
              pattern={USERNAME_PATTERN}
              title="Use letters, numbers, dots, underscores, or hyphens."
              disabled={busy}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-role">Access role</Label>
            <select
              id="edit-role"
              name="role"
              defaultValue={String(person.role)}
              disabled={busy || isSelf}
              className="h-10 rounded-md border bg-background px-3 text-sm disabled:opacity-60"
            >
              {(currentRole === 1 || person.role === 1) && (
                <option value="1">1 · Root / Developer</option>
              )}
              <option value="2">2 · Admin</option>
              <option value="3">3 · Collector</option>
              <option value="4">4 · Residence</option>
            </select>
            {isSelf && (
              <input type="hidden" name="role" value={String(person.role)} />
            )}
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AccountsClient({
  people: initialPeople,
  currentUserId,
  currentRole,
  permissions,
}: {
  people: Person[]
  currentUserId: string
  currentRole: AccessRole
  permissions: PageActionPermissions
}) {
  const router = useRouter()
  const [people, setPeople] = useState(initialPeople)
  const [activeTab, setActiveTab] = useState("all")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [showCreatePassword, setShowCreatePassword] = useState(false)
  const [showCreateConfirm, setShowCreateConfirm] = useState(false)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const selectedPerson =
    people.find((person) => person.id === selectedPersonId) ?? null

  useEffect(() => {
    setPeople(initialPeople)
  }, [initialPeople])

  function refreshList() {
    router.refresh()
  }

  const columns: ColumnDef<Person>[] = [
    {
      id: "user",
      header: "User",
      accessorFn: (person) => person.name,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.original.name} />
          <span>{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: "username",
      header: "Username",
      cell: ({ row }) => row.original.username || "—",
    },
    { accessorKey: "email", header: "Email" },
    {
      id: "role",
      header: "Access role",
      accessorFn: (person) => ACCESS_ROLES[person.role],
      cell: ({ row }) => <Badge>{ACCESS_ROLES[row.original.role]}</Badge>,
    },
    {
      id: "addedBy",
      header: "Added by",
      accessorFn: (person) => person.addedBy || "System",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.addedBy || "System"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (person) => (person.active ? "Active" : "Inactive"),
      cell: ({ row }) => (
        <Badge variant={row.original.active ? "default" : "secondary"}>
          {row.original.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <AccountActions
          person={row.original}
          currentUserId={currentUserId}
          currentRole={currentRole}
          permissions={permissions}
          onRefresh={refreshList}
        />
      ),
    },
  ]

  const defaultCreateRole =
    activeTab.startsWith("role-") &&
    (currentRole === 1 || activeTab !== "role-1")
      ? activeTab.replace("role-", "")
      : "3"

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password") ?? "")
    const confirmPassword = String(form.get("confirm_password") ?? "")
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }
    setBusy(true)
    try {
      await requestJson(
        "/api/accounts",
        {
          method: "POST",
          body: JSON.stringify({
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            username: String(form.get("username") ?? ""),
            role: Number(form.get("role") ?? 3),
            password,
            confirm_password: confirmPassword,
          }),
        },
        "Unable to create account."
      )
      setOpen(false)
      refreshList()
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to create account."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
            <TabsTrigger
              value="all"
              className="px-3 py-1.5 text-xs sm:text-sm"
            >
              <span>All Accounts</span>
              <Badge variant="secondary" className="ml-1 text-[10px]">
                {people.length}
              </Badge>
            </TabsTrigger>
            {ROLE_TABS.map((role) => {
              const count = people.filter((p) => p.role === role).length
              return (
                <TabsTrigger
                  key={role}
                  value={`role-${role}`}
                  className="px-3 py-1.5 text-xs sm:text-sm"
                >
                  <span>
                    {role} · {ACCESS_ROLES[role]}
                  </span>
                  <Badge variant="secondary" className="ml-1 text-[10px]">
                    {count}
                  </Badge>
                </TabsTrigger>
              )
            })}
          </TabsList>

          {permissions.canAdd && (
            <Button
              onClick={() => {
                setError("")
                setShowCreatePassword(false)
                setShowCreateConfirm(false)
                setOpen(true)
              }}
            >
              <CirclePlus /> Create account
            </Button>
          )}
        </div>

        <TabsContent value="all">
          <DataTable
            label="accounts"
            data={people}
            columns={columns}
            onRowClick={
              permissions.canView
                ? (person) => setSelectedPersonId(person.id)
                : undefined
            }
          />
        </TabsContent>

        {ROLE_TABS.map((role) => (
          <TabsContent key={role} value={`role-${role}`}>
            <DataTable
              label={`${ACCESS_ROLES[role].toLowerCase()} accounts`}
              data={people.filter((person) => person.role === role)}
              columns={columns}
              onRowClick={
                permissions.canView
                  ? (person) => setSelectedPersonId(person.id)
                  : undefined
              }
            />
          </TabsContent>
        ))}
      </Tabs>

      {selectedPerson && permissions.canView && (
        <RecordSheet
          title="Account details"
          description="Review this account's information and access level."
          onClose={() => setSelectedPersonId(null)}
        >
          <PersonDetails person={selectedPerson} />
        </RecordSheet>
      )}

      {open && permissions.canAdd && (
        <Dialog open onOpenChange={(next) => !next && !busy && setOpen(false)}>
          <DialogContent showCloseButton={!busy} className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create account</DialogTitle>
              <DialogDescription>
                Add a new user account and assign its access role.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={create} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="create-name">Full name</Label>
                <Input
                  id="create-name"
                  name="name"
                  placeholder="Juan Dela Cruz"
                  disabled={busy}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="create-email">Email</Label>
                <Input
                  id="create-email"
                  name="email"
                  type="email"
                  placeholder="user@example.com"
                  disabled={busy}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="create-username">Username</Label>
                <Input
                  id="create-username"
                  name="username"
                  placeholder="username"
                  minLength={3}
                  maxLength={80}
                  pattern={USERNAME_PATTERN}
                  title="Use letters, numbers, dots, underscores, or hyphens."
                  disabled={busy}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="create-role">Access role</Label>
                <select
                  id="create-role"
                  name="role"
                  defaultValue={defaultCreateRole}
                  disabled={busy}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  {currentRole === 1 && (
                    <option value="1">1 · Root / Developer</option>
                  )}
                  <option value="2">2 · Admin</option>
                  <option value="3">3 · Collector</option>
                  <option value="4">4 · Residence</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="create-password">Password</Label>
                <div className="relative">
                  <Input
                    id="create-password"
                    name="password"
                    type={showCreatePassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    className="pr-11"
                    minLength={8}
                    maxLength={128}
                    disabled={busy}
                    required
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    aria-label={
                      showCreatePassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showCreatePassword}
                    onClick={() => setShowCreatePassword((v) => !v)}
                  >
                    {showCreatePassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="create-confirm-password">
                  Confirm password
                </Label>
                <div className="relative">
                  <Input
                    id="create-confirm-password"
                    name="confirm_password"
                    type={showCreateConfirm ? "text" : "password"}
                    placeholder="Repeat password"
                    className="pr-11"
                    minLength={8}
                    maxLength={128}
                    disabled={busy}
                    required
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    aria-label={
                      showCreateConfirm
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    aria-pressed={showCreateConfirm}
                    onClick={() => setShowCreateConfirm((v) => !v)}
                  >
                    {showCreateConfirm ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button disabled={busy}>
                  {busy ? "Creating…" : "Create account"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
