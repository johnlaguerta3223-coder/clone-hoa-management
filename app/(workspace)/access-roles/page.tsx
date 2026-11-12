import { PermissionMatrix } from "@/app/(workspace)/access-roles/permission-matrix"

import { requirePageAccess } from "@/lib/session"

export default async function AccessRolesPage() {
  const session = await requirePageAccess("manageAccessRoles")

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Access Roles</h1>
        <p className="text-sm text-muted-foreground">
          The central permission matrix used by protected pages and navigation.
        </p>
      </div>
      <PermissionMatrix />
      {/*
        <CardHeader>
          <CardTitle>Roles 1–5</CardTitle>
          <CardDescription>Only role 1 can open this page.</CardDescription>
        </CardHeader>
        <CardContent>
          <PermissionTable />
        </CardContent>
      */}
    </div>
  )
}
