"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ACCESS_ROLES, PAGE_ACCESS, type AccessRole, type PagePermission } from "@/lib/access-control"
import { PERMISSION_LABELS } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"
const roles = [1, 2, 3, 4] as AccessRole[]
const actions = ["view", "add", "edit", "delete"] as const
export function PermissionMatrix() {
  const [matrix, setMatrix] = useState(() => Object.fromEntries(Object.entries(PAGE_ACCESS).flatMap(([page, allowed]) => actions.map((action) => [`${page}:${action}`, Object.fromEntries(roles.map((role) => [String(role), action === "view" && (allowed as readonly number[]).includes(role)]))]))))
  const [message, setMessage] = useState("")
  async function save() { await requestJson("/api/access-permissions", { method: "POST", body: JSON.stringify({ matrix }) }, "Unable to save permissions."); setMessage("Permissions saved.") }
  return <div className="grid gap-4 rounded-xl border bg-card p-4"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Page permissions</h2><p className="text-sm text-muted-foreground">Configure View, Add, Edit, and Delete for each role.</p></div><Button onClick={save}>Save changes</Button></div>{message && <p className="text-sm text-primary">{message}</p>}<div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead><tr className="border-b text-left"><th className="p-3">Page / capability</th>{roles.map((role) => <th key={role} className="p-3">{role} · {ACCESS_ROLES[role]}</th>)}</tr></thead><tbody>{Object.keys(PAGE_ACCESS).map((page) => <tr key={page} className="border-b"><td className="p-3">{PERMISSION_LABELS[page as PagePermission]}</td>{roles.map((role) => <td key={role} className="p-3"><div className="grid grid-cols-2 gap-1">{actions.map((action) => { const key = `${page}:${action}`; const checked = matrix[key]?.[String(role)]; return <button key={action} type="button" onClick={() => { setMatrix((m) => ({ ...m, [key]: { ...m[key], [String(role)]: !checked } })); setMessage("") }} className={`rounded border px-2 py-1 text-xs capitalize ${checked ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}>{action}</button> })}</div></td>)}</tr>)}</tbody></table></div></div>
}
