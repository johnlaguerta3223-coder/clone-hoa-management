import { requirePageAccess } from "@/lib/session"
import { loadProfile } from "@/lib/profile-data"
import { PageHeading } from "@/components/workspace/page-heading"
import { PageClient } from "@/app/(workspace)/profile/client"

export default async function Page() {
  const session = await requirePageAccess("profile")
  const profile = await loadProfile(session.userId)
  return (
    <div className="flex w-full max-w-[1200px] flex-1 flex-col gap-6 p-4 sm:p-6">
      <PageHeading module="profile" />
      <PageClient
        userId={session.userId}
        profile={profile}
        role={session.role}
        userName={session.name}
        email={session.email}
        canEdit={session.permissions.canEdit}
      />
    </div>
  )
}
