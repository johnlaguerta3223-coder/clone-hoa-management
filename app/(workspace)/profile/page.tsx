import { requirePageAccess } from "@/lib/session"
import { loadProfile } from "@/lib/profile-data"
import { loadCatalog } from "@/lib/workspace-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/profile/client"
export default async function Page() {
  const session = await requirePageAccess("profile")
  const [profile, catalog] = await Promise.all([
    loadProfile(session.userId),
    loadCatalog(),
  ])
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeading module="profile" />
      <PageClient
        userId={session.userId}
        profile={profile}
        catalog={catalog}
        role={session.role}
        userName={session.name}
        email={session.email}
        today={new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Manila",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date())}
      />
    </div>
  )
}
