import { SidebarFooter } from "@/components/ui/sidebar"
import { ProfileMenu } from "@/components/layout/navbar/profile-menu"
import { ACCESS_ROLES, type AccessRole } from "@/lib/access-control"
export function AppSidebarFooter({
  userName,
  accessRole,
}: {
  userName: string
  accessRole: AccessRole
}) {
  return (
    <SidebarFooter className="border-t border-sidebar-border">
      <ProfileMenu name={userName} roleLabel={ACCESS_ROLES[accessRole]} />
    </SidebarFooter>
  )
}
