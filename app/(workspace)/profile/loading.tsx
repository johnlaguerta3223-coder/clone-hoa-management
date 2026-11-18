import {
  PageHeadingSkeleton,
  ProfileCardsSkeleton,
} from "@/components/layout/data-table/datatable-skeleton"

export default function ProfileLoading() {
  return (
    <div
      className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8"
      role="status"
      aria-label="Loading profile"
    >
      <PageHeadingSkeleton />
      <ProfileCardsSkeleton />
    </div>
  )
}
