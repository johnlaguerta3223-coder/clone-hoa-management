"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Eye, Lock, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  ACCESS_ROLES,
  PAGE_ACCESS,
  PERMISSION_ACTIONS,
  PERMISSION_ACTION_LABELS,
  normalizePermissionMatrix,
  type AccessRole,
  type PagePermission,
  type PermissionAction,
  type PermissionMatrix as PermissionMatrixData,
} from "@/lib/access-control"
import { PERMISSION_LABELS } from "@/lib/workspace"
import { requestJson } from "@/services/api-client"

const roles = [1, 2, 3, 4] as AccessRole[]
const pages = Object.keys(PAGE_ACCESS) as PagePermission[]
const recordActions: PermissionAction[] = ["view", "add", "edit", "delete"]

export function PermissionMatrix({
  initialMatrix,
}: {
  initialMatrix?: PermissionMatrixData
}) {
  const router = useRouter()
  const [matrix, setMatrix] = useState<PermissionMatrixData>(() =>
    normalizePermissionMatrix(initialMatrix)
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    if (initialMatrix) {
      setMatrix(normalizePermissionMatrix(initialMatrix))
      return
    }

    let active = true
    requestJson<{ matrix?: PermissionMatrixData }>(
      "/api/access-permissions",
      { method: "GET" },
      "Unable to load permissions."
    )
      .then((res) => {
        if (active && res.matrix) {
          setMatrix(normalizePermissionMatrix(res.matrix))
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [initialMatrix])

  function togglePermission(
    page: PagePermission,
    action: PermissionAction,
    role: AccessRole
  ) {
    if (role === 1) return
    const roleKey = String(role)
    const key = `${page}:${action}`
    const checked = Boolean(matrix[key]?.[roleKey])

    setMatrix((current) => {
      const next = {
        ...current,
        [key]: {
          ...current[key],
          "1": true,
          [roleKey]: !checked,
        },
      }
      // When turning off View Page, also turn off record actions for that page
      if (action === "page" && checked) {
        for (const recordAction of recordActions) {
          const actionKey = `${page}:${recordAction}`
          next[actionKey] = {
            ...next[actionKey],
            "1": true,
            [roleKey]: false,
          }
        }
      }
      // When enabling any record action, automatically enable View Page so the role can open the page
      if (action !== "page" && !checked) {
        const pageKey = `${page}:page`
        next[pageKey] = {
          ...next[pageKey],
          "1": true,
          [roleKey]: true,
        }
      }
      return next
    })
    setMessage("")
    setError("")
  }

  function setAllForRole(role: AccessRole, enabled: boolean) {
    if (role === 1) return
    const roleKey = String(role)
    setMatrix((current) => {
      const next = { ...current }
      for (const page of pages) {
        for (const action of PERMISSION_ACTIONS) {
          const key = `${page}:${action}`
          next[key] = {
            ...next[key],
            "1": true,
            [roleKey]: enabled,
          }
        }
      }
      return next
    })
    setMessage("")
    setError("")
  }

  async function save() {
    setBusy(true)
    setMessage("")
    setError("")
    try {
      const normalized = normalizePermissionMatrix(matrix)
      const response = await requestJson<{ matrix?: PermissionMatrixData }>(
        "/api/access-permissions",
        {
          method: "POST",
          body: JSON.stringify({ matrix: normalized }),
        },
        "Unable to save permissions."
      )
      setMatrix(normalizePermissionMatrix(response.matrix ?? normalized))
      setMessage("Permissions saved and applied across all pages.")
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save permissions."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">Access Role Permissions</h2>
          <p className="text-sm text-muted-foreground">
            Configure which access roles can view each page, and separately
            control View, Add / Create, Edit, and Delete actions per page.
          </p>
        </div>
        <Button onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </div>

      {message && <p className="text-sm text-primary">{message}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Page Visibility Summary across Roles */}
      <section className="rounded-xl border bg-muted/20 p-4">
        <h3 className="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Page Visibility Overview (Which Access Roles Can View Each Page)
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => {
            const allowedRoles = roles.filter((role) =>
              role === 1 ? true : Boolean(matrix[`${page}:page`]?.[String(role)])
            )
            return (
              <div
                key={page}
                className="flex flex-col justify-between gap-2 rounded-lg border bg-card p-3"
              >
                <span className="text-sm font-medium">
                  {PERMISSION_LABELS[page]}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {allowedRoles.map((role) => (
                    <Badge
                      key={role}
                      variant={role === 1 ? "default" : "secondary"}
                      className="text-[11px]"
                    >
                      {role} · {ACCESS_ROLES[role]}
                    </Badge>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <Tabs defaultValue="role-1" className="w-full gap-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
          {roles.map((role) => {
            const totalPages = pages.length
            const enabledPages =
              role === 1
                ? totalPages
                : pages.filter((page) =>
                    Boolean(matrix[`${page}:page`]?.[String(role)])
                  ).length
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
                  {enabledPages}/{totalPages} pages
                </Badge>
              </TabsTrigger>
            )
          })}
          <TabsTrigger
            value="all-roles"
            className="px-3 py-1.5 text-xs sm:text-sm"
          >
            All Roles Matrix
          </TabsTrigger>
        </TabsList>

        {roles.map((role) => {
          const isRoot = role === 1
          return (
            <TabsContent
              key={role}
              value={`role-${role}`}
              className="grid gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center gap-2">
                  <Badge>{role} · {ACCESS_ROLES[role]}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {isRoot
                      ? "Full system access (automatically seeded and locked)"
                      : "Configure page visibility and individual View, Add / Create, Edit, and Delete actions below."}
                  </span>
                </div>
                {!isRoot && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAllForRole(role, true)}
                    >
                      Enable all
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAllForRole(role, false)}
                    >
                      Clear all
                    </Button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left">
                      <th className="p-3 font-medium">Page</th>
                      <th className="border-r bg-primary/5 p-3 text-center font-medium">
                        Can View Page (Sidebar & Route)
                      </th>
                      <th className="p-3 text-center font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3.5" /> View
                        </span>
                      </th>
                      <th className="p-3 text-center font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Plus className="size-3.5" /> Add / Create
                        </span>
                      </th>
                      <th className="p-3 text-center font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Pencil className="size-3.5" /> Edit
                        </span>
                      </th>
                      <th className="p-3 text-center font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Trash2 className="size-3.5" /> Delete
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pages.map((page) => {
                      const canAccessPage = isRoot
                        ? true
                        : Boolean(matrix[`${page}:page`]?.[String(role)])
                      return (
                        <tr key={page} className="border-b last:border-b-0">
                          <td className="p-3 font-medium">
                            {PERMISSION_LABELS[page]}
                          </td>
                          <td className="border-r bg-primary/5 p-3 text-center">
                            <button
                              type="button"
                              disabled={isRoot}
                              onClick={() =>
                                togglePermission(page, "page", role)
                              }
                              className={`inline-flex min-w-28 items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                canAccessPage
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-background text-muted-foreground hover:bg-muted"
                              } ${isRoot ? "cursor-default opacity-90" : ""}`}
                            >
                              {isRoot ? (
                                <Lock className="size-3" />
                              ) : canAccessPage ? (
                                <Check className="size-3.5" />
                              ) : null}
                              {canAccessPage ? "Page Enabled" : "Page Hidden"}
                            </button>
                          </td>
                          {recordActions.map((action) => {
                            const key = `${page}:${action}`
                            const checked = isRoot
                              ? true
                              : Boolean(matrix[key]?.[String(role)])
                            return (
                              <td key={action} className="p-3 text-center">
                                <button
                                  type="button"
                                  disabled={isRoot}
                                  title={
                                    isRoot
                                      ? "Root / Developer always has all access"
                                      : undefined
                                  }
                                  onClick={() =>
                                    togglePermission(page, action, role)
                                  }
                                  className={`min-w-24 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                                    checked
                                      ? "border-primary bg-primary/10 text-primary"
                                      : "text-muted-foreground hover:bg-muted"
                                  } ${isRoot ? "cursor-default opacity-90" : ""}`}
                                >
                                  {PERMISSION_ACTION_LABELS[action]}
                                </button>
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          )
        })}

        <TabsContent value="all-roles">
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-medium">Page</th>
                  {roles.map((role) => (
                    <th key={role} className="p-3 font-medium">
                      {role} · {ACCESS_ROLES[role]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page} className="border-b last:border-b-0">
                    <td className="p-3 font-medium">
                      {PERMISSION_LABELS[page]}
                    </td>
                    {roles.map((role) => {
                      const isRoot = role === 1
                      const pageEnabled = isRoot
                        ? true
                        : Boolean(matrix[`${page}:page`]?.[String(role)])
                      return (
                        <td key={role} className="p-3 align-top">
                          <div className="grid gap-2">
                            <button
                              type="button"
                              disabled={isRoot}
                              onClick={() =>
                                togglePermission(page, "page", role)
                              }
                              className={`flex w-full items-center justify-center gap-1.5 rounded border px-2 py-1.5 text-xs font-semibold ${
                                pageEnabled
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "text-muted-foreground"
                              } ${isRoot ? "cursor-default opacity-90" : ""}`}
                            >
                              {pageEnabled ? "View Page: ON" : "View Page: OFF"}
                            </button>
                            <div className="grid grid-cols-2 gap-1">
                              {recordActions.map((action) => {
                                const key = `${page}:${action}`
                                const checked = isRoot
                                  ? true
                                  : Boolean(matrix[key]?.[String(role)])
                                return (
                                  <button
                                    key={action}
                                    type="button"
                                    disabled={isRoot}
                                    onClick={() =>
                                      togglePermission(page, action, role)
                                    }
                                    className={`rounded border px-2 py-1 text-xs ${
                                      checked
                                        ? "border-primary bg-primary/10 font-medium text-primary"
                                        : "text-muted-foreground"
                                    } ${isRoot ? "cursor-default opacity-90" : ""}`}
                                  >
                                    {PERMISSION_ACTION_LABELS[action]}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
