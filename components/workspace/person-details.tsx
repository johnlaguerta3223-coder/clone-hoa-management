"use client"

import { DisplayValue } from "@/components/ui/display-value"
import { Avatar } from "@/components/workspace/avatar"
import { ACCESS_ROLES } from "@/lib/access-control"
import { Badge } from "@/components/ui/badge"
import { type Person } from "@/lib/workspace"

export function PersonDetails({ person }: { person: Person }) {
  const details = [
    { label: "Full name", value: person.name },
    { label: "Username", value: person.username || "Not set" },
    { label: "Email", value: person.email },
    {
      label: "Access role",
      value: `${person.role} · ${ACCESS_ROLES[person.role]}`,
    },
    { label: "Status", value: person.active ? "Active" : "Inactive" },
    { label: "Added by", value: person.addedBy || "System" },
    ...(person.fullAddress
      ? [{ label: "Address", value: person.fullAddress }]
      : []),
  ]

  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4 rounded-xl border p-5">
        <Avatar name={person.name} className="size-16 text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold break-words">{person.name}</h3>
          <p className="text-sm break-words text-muted-foreground">
            {person.email}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge>{ACCESS_ROLES[person.role]}</Badge>
            <Badge variant={person.active ? "default" : "secondary"}>
              {person.active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>
      </div>

      <section className="rounded-xl border p-5">
        <h4 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Account Information
        </h4>
        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 text-sm font-medium break-words">
                <DisplayValue value={item.value} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
