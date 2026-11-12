"use client"
import { Sidebar, SidebarContent, SidebarRail } from "@/components/ui/sidebar"
import { type AccessRole } from "@/lib/access-control"
import { AppSidebarHeader } from "@/components/layout/sidebar/sidebar-header"
import { AppSidebarFooter } from "@/components/layout/sidebar/sidebar-footer"
import { NavMain } from "@/components/layout/sidebar/nav-main"
import { ScrollArea } from "@/components/ui/scroll-area"
export function AppSidebar({
  accessRole,
  userName,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  accessRole: AccessRole
  userName: string
}) {
  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <AppSidebarHeader />
      <ScrollArea className="min-h-0">
        <SidebarContent>
          <NavMain accessRole={accessRole} />
        </SidebarContent>
      </ScrollArea>
      {/* <AppSidebarFooter userName={userName} accessRole={accessRole} /> */}
      <SidebarRail />
    </Sidebar>
  )
}
