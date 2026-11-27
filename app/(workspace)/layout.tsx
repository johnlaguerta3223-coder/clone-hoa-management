import { AppSidebar } from "@/components/layout/sidebar/app-sidebar"
import { AppNavbar } from "@/components/layout/navbar/app-navbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { ensureAccessPermissionsSeeded } from "@/lib/access-permissions-data"
import { requireSession } from "@/lib/session"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()
  const { matrix } = await ensureAccessPermissionsSeeded(session.userId)

  return (
    <SidebarProvider>
      <AppSidebar
        accessRole={session.role}
        userName={session.name}
        permissions={matrix}
      />
      <SidebarInset className="min-w-0 overflow-hidden">
        <AppNavbar
          name={session.name}
          email={session.email}
          roleLabel={session.roleLabel}
        />
        <div className="flex w-full items-center justify-center">
          <div className="w-full max-w-[1200px]">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
