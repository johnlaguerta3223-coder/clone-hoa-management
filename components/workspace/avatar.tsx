import { cn } from "@/lib/utils"

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export function Avatar({
  name,
  className,
}: {
  name?: string | null
  className?: string
}) {
  const label = name?.trim() || "User"
  return (
    <span
      aria-label={label}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-muted/10 border-2 border-primary text-sm font-medium text-muted-foreground",
        className
      )}
    >
      {initials(name || "") || "U"}
    </span>
  )
}
