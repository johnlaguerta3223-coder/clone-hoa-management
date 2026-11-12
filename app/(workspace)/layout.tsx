import { AppSidebar } from "@/components/layout/sidebar/app-sidebar"
import { AppNavbar } from "@/components/layout/navbar/app-navbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireSession } from "@/lib/session"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()

  return (
    <SidebarProvider>
      <AppSidebar accessRole={session.role} userName={session.name} />
      <SidebarInset className="min-w-0 overflow-hidden">
        <AppNavbar
          name={session.name}
          email={session.email}
          roleLabel={session.roleLabel}
        />
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
