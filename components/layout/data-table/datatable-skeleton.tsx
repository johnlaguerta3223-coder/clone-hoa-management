import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function PageHeadingSkeleton() {
  return (
    <div className="border-l-4 border-primary pl-4">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="mt-2 h-7 w-48" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
    </div>
  )
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-xl border bg-card p-5 shadow-sm"
        >
          <Skeleton className="size-14 rounded-xl" />
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function TabsToolbarSkeleton({
  tabs = 5,
  actions = 1,
}: {
  tabs?: number
  actions?: number
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1">
        {Array.from({ length: tabs }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-28 rounded-md bg-background/70" />
        ))}
      </div>
      <div className="flex items-center gap-2">
        {Array.from({ length: actions }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-36 rounded-md" />
        ))}
      </div>
    </div>
  )
}

export function DataTableSkeleton({
  columns = 6,
  rows = 6,
  showFilterInputs = true,
}: {
  columns?: number
  rows?: number
  showFilterInputs?: boolean
}) {
  return (
    <div
      className="grid min-w-0 gap-3"
      role="status"
      aria-label="Loading table data"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-full sm:max-w-sm" />
        <Skeleton className="ml-auto h-9 w-28" />
      </div>

      {/* Mobile card skeleton */}
      <div className="grid min-w-0 gap-3 sm:hidden">
        <Skeleton className="h-11 w-full rounded-md" />
        {Array.from({ length: Math.min(rows, 4) }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-3 rounded-lg border bg-card p-4 shadow-sm"
          >
            {Array.from({ length: Math.min(columns, 4) }).map((__, colIndex) => (
              <div key={colIndex} className="grid gap-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Desktop table skeleton */}
      <div className="hidden overflow-hidden rounded-md border bg-card sm:block">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              {Array.from({ length: columns }).map((_, colIndex) => {
                const isLast = colIndex === columns - 1
                return (
                  <TableHead
                    key={colIndex}
                    className={
                      isLast
                        ? "w-28 min-w-28 bg-muted shadow-[-1px_0_0_var(--border)]"
                        : undefined
                    }
                  >
                    <div className="grid gap-2 py-2">
                      <Skeleton className="h-8 w-28" />
                      {showFilterInputs && !isLast && (
                        <Skeleton className="h-9 w-full min-w-24" />
                      )}
                    </div>
                  </TableHead>
                )
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <TableRow key={rowIndex}>
                {Array.from({ length: columns }).map((__, colIndex) => {
                  const isFirst = colIndex === 0
                  const isLast = colIndex === columns - 1
                  return (
                    <TableCell key={colIndex}>
                      {isFirst ? (
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-9 shrink-0 rounded-full" />
                          <Skeleton className="h-4 w-32" />
                        </div>
                      ) : isLast ? (
                        <Skeleton className="size-8 rounded-md" />
                      ) : (
                        <Skeleton className="h-4 w-24" />
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination footer skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24" />
          <div className="flex gap-1">
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function MatrixCardSkeleton() {
  return (
    <div className="grid gap-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1 sm:w-fit">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-36 rounded-md bg-background/70" />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <div className="grid grid-cols-5 border-b bg-muted/40 p-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mx-auto h-4 w-14" />
          <Skeleton className="mx-auto h-4 w-14" />
          <Skeleton className="mx-auto h-4 w-14" />
          <Skeleton className="mx-auto h-4 w-14" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="grid grid-cols-5 items-center border-b p-3 last:border-b-0"
          >
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mx-auto h-7 w-20 rounded-md" />
            <Skeleton className="mx-auto h-7 w-20 rounded-md" />
            <Skeleton className="mx-auto h-7 w-20 rounded-md" />
            <Skeleton className="mx-auto h-7 w-20 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function FormCardSkeleton() {
  return (
    <div className="max-w-3xl space-y-5 rounded-xl border bg-card p-6">
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
      <div className="grid gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-80 w-full rounded-md" />
        <Skeleton className="h-3.5 w-56" />
      </div>
      <Skeleton className="h-9 w-36 rounded-md" />
    </div>
  )
}

export function ProfileCardsSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-6">
        <Skeleton className="size-16 rounded-full lg:size-24" />
        <div className="grid gap-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-5 w-28 rounded-full" />
        </div>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <Skeleton className="mb-5 h-5 w-44" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="grid gap-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 rounded-xl border bg-card p-6">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-9 w-40 rounded-md" />
      </div>

      <div className="grid gap-4 rounded-xl border bg-card p-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
    </div>
  )
}
