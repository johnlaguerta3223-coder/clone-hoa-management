import { PermissionMatrix } from "@/app/(workspace)/access-roles/permission-matrix"
import { ensureAccessPermissionsSeeded } from "@/lib/access-permissions-data"
import { requirePageAccess } from "@/lib/session"

export default async function AccessRolesPage() {
  const session = await requirePageAccess("manageAccessRoles")
  const { matrix } = await ensureAccessPermissionsSeeded(session.userId)

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Access Roles</h1>
        <p className="text-sm text-muted-foreground">
          The central permission matrix used by protected pages and navigation.
        </p>
      </div>
      <PermissionMatrix initialMatrix={matrix} />
    </div>
  )
}
