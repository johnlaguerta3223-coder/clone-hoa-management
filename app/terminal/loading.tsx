import { Skeleton } from "@/components/ui/skeleton"

export default function TerminalLoading() {
  return (
    <main
      className="mx-auto flex min-h-screen min-h-svh w-full max-w-md flex-col gap-4 bg-muted/30 p-4"
      role="status"
      aria-label="Loading terminal"
    >
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-lg" />
      <Skeleton className="mt-auto h-12 w-full rounded-xl" />
    </main>
  )
}
