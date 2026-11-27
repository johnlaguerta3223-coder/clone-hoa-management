import { requirePageAccess } from "@/lib/session"
import { loadAnnouncements } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { AnnouncementsClient } from "./client"

export default async function AnnouncementsPage() {
  const session = await requirePageAccess("announcements")
  const announcements = await loadAnnouncements()

  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="announcements" />
      <AnnouncementsClient
        announcements={announcements}
        permissions={session.permissions}
      />
    </div>
  )
}
