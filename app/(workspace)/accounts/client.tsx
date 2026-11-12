"use client"

import { useState } from "react"
import { CirclePlus, Eye, KeyRound, MoreHorizontal, Pencil, Power } from "lucide-react"
import { Avatar } from "@/components/workspace/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { requestJson } from "@/services/api-client"
import { ACCESS_ROLES } from "@/lib/access-control"
import type { Person } from "@/lib/workspace"
import { DataTable } from "@/components/layout/data-table/datatable"
import { type ColumnDef } from "@tanstack/react-table"
import { ChangePasswordDialog } from "@/components/workspace/change-password-dialog"
import { PersonDetails } from "@/components/workspace/person-details"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

function AccountActions({ person }: { person: Person }) {
  const [view, setView] = useState(false)
  const [password, setPassword] = useState(false)
  const [edit, setEdit] = useState(false)
  const [busy, setBusy] = useState(false)
  async function toggle() {
    setBusy(true)
    await requestJson("/api/accounts", { method: "PATCH", body: JSON.stringify({ id: person.id, active: !person.active }) }, "Unable to update account.")
    window.location.reload()
  }
  return <>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${person.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => setView(true)}><Eye /> View details</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setEdit(true)}><Pencil /> Edit details</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setPassword(true)}><KeyRound /> Change password</DropdownMenuItem>
      <DropdownMenuItem disabled={busy} onClick={toggle}><Power /> {person.active ? "Set inactive" : "Set active"}</DropdownMenuItem>
    </DropdownMenuContent></DropdownMenu>
    {view && <RecordSheet title="Account details" description="Review this account." onClose={() => setView(false)}><PersonDetails person={person} /></RecordSheet>}
    {password && <ChangePasswordDialog person={person} onClose={() => setPassword(false)} />}
    {edit && <EditAccountDialog person={person} onClose={() => setEdit(false)} />}
  </>
}

function EditAccountDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("")
    try { await requestJson("/api/accounts", { method: "PATCH", body: JSON.stringify({ id: person.id, ...Object.fromEntries(new FormData(event.currentTarget)) }) }, "Unable to update account."); onClose(); window.location.reload() }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to update account."); setBusy(false) }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><form onSubmit={submit} className="grid w-full max-w-lg gap-4 rounded-xl bg-card p-6 shadow-xl"><h2 className="text-xl font-semibold">Edit account</h2><Input name="name" defaultValue={person.name} required /><Input name="email" type="email" defaultValue={person.email} required /><Input name="username" defaultValue={person.username} required pattern="[A-Za-z0-9._-]+" /><select name="role" defaultValue={String(person.role)} className="h-10 rounded-md border bg-background px-3"><option value="1">1 · Root / Developer</option><option value="2">2 · Admin</option><option value="3">3 · Collector</option><option value="4">4 · Residence</option></select>{error && <p className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={busy}>Save changes</Button></div></form></div>
}

export function AccountsClient({ people }: { people: Person[] }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      await requestJson("/api/accounts", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) }, "Unable to create account.")
      setOpen(false); window.location.reload()
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to create account.") }
    finally { setBusy(false) }
  }
  return <>
    <div className="flex justify-end"><Button onClick={() => setOpen(true)}><CirclePlus /> Create account</Button></div>
    <DataTable
      label="accounts"
      data={people}
      columns={[
        { id: "user", header: "User", accessorFn: (person) => person.name, cell: ({ row }) => <div className="flex items-center gap-3"><Avatar name={row.original.name} /><span>{row.original.name}</span></div> },
        { accessorKey: "username", header: "Username", cell: ({ row }) => row.original.username || "—" },
        { accessorKey: "email", header: "Email" },
        { id: "role", header: "Access role", accessorFn: (person) => ACCESS_ROLES[person.role], cell: ({ row }) => <Badge>{ACCESS_ROLES[row.original.role]}</Badge> },
        { id: "status", header: "Status", accessorFn: (person) => person.active ? "Active" : "Inactive", cell: ({ row }) => <Badge variant={row.original.active ? "default" : "secondary"}>{row.original.active ? "Active" : "Inactive"}</Badge> },
        { id: "actions", header: "Actions", enableSorting: false, enableHiding: false, cell: ({ row }) => <AccountActions person={row.original} /> },
      ] as ColumnDef<Person>[]}
    />
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><form onSubmit={create} className="grid w-full max-w-lg gap-4 rounded-xl bg-card p-6 shadow-xl"><h2 className="text-xl font-semibold">Create account</h2><Input name="name" placeholder="Name" required /><Input name="email" type="email" placeholder="Email" required /><Input name="username" placeholder="Username" required pattern="[A-Za-z0-9._-]+" /><select name="role" className="h-10 rounded-md border bg-background px-3" defaultValue="3"><option value="1">1 · Root / Developer</option><option value="2">2 · Admin</option><option value="3">3 · Collector</option><option value="4">4 · Residence</option></select><Input name="password" type="password" placeholder="Password" minLength={8} required /><Input name="confirm_password" type="password" placeholder="Confirm password" minLength={8} required />{error && <p className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={busy}>{busy ? "Creating…" : "Create account"}</Button></div></form></div>}
  </>
}
