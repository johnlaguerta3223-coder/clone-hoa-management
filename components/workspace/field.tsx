import { type ReactNode } from "react"
export const control =
  "min-h-10 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}
