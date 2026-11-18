"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  canAccess,
  type AccessRole,
  type PermissionMatrix,
} from "@/lib/access-control"
import { sidebarNavigation } from "@/components/layout/sidebar/data"
export function NavMain({
  accessRole,
  permissions,
}: {
  accessRole: AccessRole
  permissions?: PermissionMatrix
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const navigation = sidebarNavigation(accessRole, permissions)
  return (
    <>
      {["Workspace", "Manage System", "Account"].map((group) => {
        const items = navigation.filter(
          (item) =>
            ("group" in item
              ? item.group
              : item.permission === "manageAccessRoles"
                ? "Manage System"
                : "Workspace") === group
        )
        if (!items.length) return null
        return (
          <SidebarGroup key={group}>
            <SidebarGroupLabel className="my-1">{group}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items
                  .filter((item) =>
                    canAccess(accessRole, item.permission, "page", permissions)
                  )
                  .map((item) => (
                    <SidebarMenuItem className="my-1" key={item.href}>
                      <SidebarMenuButton
                        isActive={
                          item.href === "/dashboard"
                            ? pathname === item.href
                            : pathname.startsWith(item.href)
                        }
                        asChild
                        tooltip={item.title}
                        onClick={() => setOpenMobile(false)}
                      >
                        <Link href={item.href}>
                          <item.icon aria-hidden="true" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )
      })}
    </>
  )
}
