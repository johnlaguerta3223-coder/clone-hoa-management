export default function DashboardLoading() {
  return (
    <div
      className="grid gap-4 p-6"
      role="status"
      aria-label="Loading dashboard"
    >
      <div className="h-8 w-60 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <p className="text-sm text-muted-foreground">Loading your workspace…</p>
    </div>
  )
}
