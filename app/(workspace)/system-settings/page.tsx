import { requirePageAccess } from "@/lib/session"
import { loadSystemSettings } from "@/lib/system-settings"
import { PageHeading } from "@/components/workspace/page-heading"
import { SystemSettingsClient } from "./client"

export default async function SystemSettingsPage() {
  const session = await requirePageAccess("systemSettings")
  const settings = await loadSystemSettings()

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="system-settings" />
      <SystemSettingsClient
        initialSettings={settings}
        userRole={session.role}
      />
    </div>
  )
}
