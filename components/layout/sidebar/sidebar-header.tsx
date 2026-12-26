import Link from "next/link"
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar"
import Image from "next/image"
export function AppSidebarHeader() {
  return (
    <SidebarHeader className="p-2 mb-2">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" asChild tooltip="UHVHAI HOA Management System">
            <Link href="/dashboard">
              <Image
                src="/logo.svg"
                alt="UHVHAI Logo"
                className="rounded-full"
                width={32}
                height={32}
              />
              <span className="grid">
                <span className="text-sm font-bold text-primary uppercase">
                  UHVHAI
                </span>
                <span className="text-xs text-muted-foreground">
                  HOA Management System
                </span>
              </span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}
