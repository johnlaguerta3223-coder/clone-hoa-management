"use client"
import { Sidebar, SidebarContent, SidebarRail } from "@/components/ui/sidebar"
import { type AccessRole, type PermissionMatrix } from "@/lib/access-control"
import { AppSidebarHeader } from "@/components/layout/sidebar/sidebar-header"
import { AppSidebarFooter } from "@/components/layout/sidebar/sidebar-footer"
import { NavMain } from "@/components/layout/sidebar/nav-main"
import { ScrollArea } from "@/components/ui/scroll-area"
export function AppSidebar({
  accessRole,
  userName,
  permissions,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  accessRole: AccessRole
  userName: string
  permissions?: PermissionMatrix
}) {
  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <AppSidebarHeader />

      <SidebarContent>
        <NavMain accessRole={accessRole} permissions={permissions} />
      </SidebarContent>
      {/* <AppSidebarFooter userName={userName} accessRole={accessRole} /> */}
      <SidebarRail />
    </Sidebar>
  )
}
