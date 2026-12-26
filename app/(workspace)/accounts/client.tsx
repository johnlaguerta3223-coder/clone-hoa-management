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
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { requestJson } from "@/services/api-client"
import {
  ACCESS_ROLES,
  type AccessRole,
  type PageActionPermissions,
} from "@/lib/access-control"
import { OFFICIAL_STREETS } from "@/lib/hoa-masterlist"
import type { Person, ResidenceRecord } from "@/lib/workspace"
import { DataTable } from "@/components/layout/data-table/datatable"
import { type ColumnDef } from "@tanstack/react-table"
import { ChangePasswordDialog } from "@/components/workspace/change-password-dialog"
import { PersonDetails } from "@/components/workspace/person-details"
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

const USERNAME_PATTERN = "^[A-Za-z0-9._\\-]+$"
const ROLE_TABS = [1, 2, 3, 4, 5] as AccessRole[]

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
  const isProtectedRoot =
    (person.role === 1 && currentRole !== 1) ||
    (person.role === 2 && currentRole > 2)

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
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-full">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-muted-foreground">
              Menu
            </DropdownMenuLabel>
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
          </DropdownMenuGroup>
          {((canEdit && !isSelf) || canDelete) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-muted-foreground">
                  Danger zone
                </DropdownMenuLabel>
                {canEdit && !isSelf && (
                  <DropdownMenuItem disabled={busy} onClick={toggleStatus}>
                    <Power /> {person.active ? "Set inactive" : "Set active"}
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 /> Delete account
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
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
        <Dialog open onOpenChange={(open) => !open && setView(false)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Account details</DialogTitle>
              <DialogDescription>
                Review this account&apos;s information and access level.
              </DialogDescription>
            </DialogHeader>
            <PersonDetails person={person} />
          </DialogContent>
        </Dialog>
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
  const [role, setRole] = useState(String(person.role))
  const [assignedStreets, setAssignedStreets] = useState<string[]>(
    person.assigned_streets ?? []
  )
  const isSelf = person.id === currentUserId
  const roleOptions = [
    ...(currentRole === 1 || person.role === 1
      ? [{ value: "1", label: ACCESS_ROLES[1] }]
      : []),
    ...(currentRole <= 2 || person.role === 2
      ? [{ value: "2", label: ACCESS_ROLES[2] }]
      : []),
    { value: "3", label: ACCESS_ROLES[3] },
    { value: "4", label: ACCESS_ROLES[4] },
    { value: "5", label: ACCESS_ROLES[5] },
  ]

  function toggleStreet(street: string) {
    setAssignedStreets((prev) =>
      prev.includes(street)
        ? prev.filter((s) => s !== street)
        : [...prev, street]
    )
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    const formData = new FormData(event.currentTarget)
    const nextRole = Number(formData.get("role") ?? person.role)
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
            role: nextRole,
            assigned_streets: nextRole === 4 ? assignedStreets : [],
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
            <SearchDropdown
              id="edit-role"
              name="role"
              value={role}
              onValueChange={setRole}
              options={roleOptions}
              placeholder="Select access role"
              searchPlaceholder="Search access role..."
              disabled={busy || isSelf}
              required
            />
            {isSelf && (
              <input type="hidden" name="role" value={String(person.role)} />
            )}
          </div>
          {role === "4" && (
            <div className="grid gap-1.5">
              <Label>
                Assigned Streets ({assignedStreets.length || "All"})
              </Label>
              <p className="text-xs text-muted-foreground">
                Leave unchecked to allow all streets, or assign specific streets
                for this collector&apos;s terminal.
              </p>
              <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border p-2.5 text-xs">
                {OFFICIAL_STREETS.map((street) => (
                  <label
                    key={street}
                    className="flex cursor-pointer items-center gap-1.5"
                  >
                    <input
                      type="checkbox"
                      checked={assignedStreets.includes(street)}
                      onChange={() => toggleStreet(street)}
                      disabled={busy}
                    />
                    <span className="truncate">{street}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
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
            <Button disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AccountsClient({
  people: initialPeople,
  residences = [],
  currentUserId,
  currentRole,
  permissions,
}: {
  people: Person[]
  residences?: ResidenceRecord[]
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
  const [createRole, setCreateRole] = useState("4")
  const [createStreets, setCreateStreets] = useState<string[]>([])
  const [createResidenceId, setCreateResidenceId] = useState("")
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
          <span className="grid">
            <span className="text-sm">{row.original.name}</span>
            <span className="text-xs text-muted-foreground">
              {row.original.email}
            </span>
          </span>
        </div>
      ),
    },
    {
      accessorKey: "username",
      header: "Username",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.username || "No username."}
        </span>
      ),
    },
    // { accessorKey: "email", header: "Email" },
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
        <span className="text-xs text-muted-foreground">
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
      : "4"

  const createRoleOptions = [
    ...(currentRole === 1 ? [{ value: "1", label: ACCESS_ROLES[1] }] : []),
    ...(currentRole <= 2 ? [{ value: "2", label: ACCESS_ROLES[2] }] : []),
    { value: "3", label: ACCESS_ROLES[3] },
    { value: "4", label: ACCESS_ROLES[4] },
    { value: "5", label: ACCESS_ROLES[5] },
  ]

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
            role: Number(form.get("role") ?? 4),
            assigned_streets: createRole === "4" ? createStreets : [],
            residence_id: createRole === "5" ? createResidenceId : "",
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
            <TabsTrigger value="all" className="px-3 py-1.5 text-xs sm:text-sm">
              <span>All Accounts</span>
              {/* <Badge variant="secondary" className="ml-1 text-[10px]">
                {people.length}
              </Badge> */}
            </TabsTrigger>
            {ROLE_TABS.map((role) => {
              const count = people.filter((p) => p.role === role).length
              return (
                <TabsTrigger
                  key={role}
                  value={`role-${role}`}
                  className="px-3 py-1.5 text-xs sm:text-sm"
                >
                  <span>{ACCESS_ROLES[role]}</span>
                  {/* <Badge variant="secondary" className="ml-1 text-[10px]">
                    {count}
                  </Badge> */}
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
                setCreateRole(defaultCreateRole)
                setCreateResidenceId("")
                setOpen(true)
              }}
            >
              <CirclePlus /> Add account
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
        <Dialog
          open
          onOpenChange={(open) => !open && setSelectedPersonId(null)}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Account details</DialogTitle>
              <DialogDescription>
                Review this account&apos;s information and access level.
              </DialogDescription>
            </DialogHeader>
            <PersonDetails person={selectedPerson} />
          </DialogContent>
        </Dialog>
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
                <SearchDropdown
                  id="create-role"
                  name="role"
                  value={createRole}
                  onValueChange={setCreateRole}
                  options={createRoleOptions}
                  placeholder="Select access role"
                  searchPlaceholder="Search access role..."
                  disabled={busy}
                  required
                />
              </div>
              {createRole === "4" && (
                <div className="grid gap-1.5">
                  <Label>
                    Assigned Streets ({createStreets.length || "All"})
                  </Label>
                  <div className="grid max-h-32 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border p-2.5 text-xs">
                    {OFFICIAL_STREETS.map((street) => (
                      <label
                        key={street}
                        className="flex cursor-pointer items-center gap-1.5"
                      >
                        <input
                          type="checkbox"
                          checked={createStreets.includes(street)}
                          onChange={() =>
                            setCreateStreets((prev) =>
                              prev.includes(street)
                                ? prev.filter((s) => s !== street)
                                : [...prev, street]
                            )
                          }
                          disabled={busy}
                        />
                        <span className="truncate">{street}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {createRole === "5" && (
                <div className="grid gap-1.5">
                  <Label htmlFor="create-household">
                    Linked Household (Strictly 1 Account per Household)
                  </Label>
                  <select
                    id="create-household"
                    value={createResidenceId}
                    onChange={(e) => setCreateResidenceId(e.target.value)}
                    disabled={busy}
                    required={residences.length > 0}
                    className="h-10 rounded-md border bg-background px-3 text-xs"
                  >
                    <option value="">Select household to link…</option>
                    {residences.map((res) => {
                      const alreadyLinked = Boolean(res.account_id)
                      const addr = [
                        res.street ? `${res.street} St.` : "",
                        res.blk ? `Blk ${res.blk}` : "",
                        res.lot ? `Lot ${res.lot}` : "",
                      ]
                        .filter(Boolean)
                        .join(" ")
                      return (
                        <option
                          key={res.id}
                          value={res.id}
                          disabled={alreadyLinked}
                        >
                          {res.registration_no} · {res.name}
                          {addr ? ` (${addr})` : ""}
                          {alreadyLinked ? " — Already has an account" : ""}
                        </option>
                      )
                    })}
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Each registered household is limited to one Homeowner portal
                    account.
                  </p>
                </div>
              )}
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
