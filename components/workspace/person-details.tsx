"use client"

import { formatDateField } from "@/lib/date-format"
import { DisplayValue } from "@/components/ui/display-value"
import { Avatar } from "@/components/workspace/avatar"
import { profileFields } from "@/lib/profile"
import { ACCESS_ROLES } from "@/lib/access-control"
import { Badge } from "@/components/ui/badge"
import { type Person } from "@/lib/workspace"
const address = new Set(["region", "province", "city", "barangay", "street"])
export function PersonDetails({ person }: { person: Person }) {
  const groups = [
    {
      title: "Personal details",
      fields: profileFields.filter(
        ({ key }) =>
          !address.has(key) &&
          !key.startsWith("mother_") &&
          !key.startsWith("father_")
      ),
    },
    {
      title: "Address",
      fields: profileFields.filter(({ key }) => address.has(key)),
    },
    {
      title: "Emergency contact",
      fields: profileFields.filter(
        ({ key }) => key.startsWith("mother_") || key.startsWith("father_")
      ),
    },
  ]
  return (
    <div className="mb-6 grid gap-6">
      <div className="flex items-center gap-4 rounded-xl border p-6">
        <Avatar name={person.name} className="size-20 text-xl" />
        <div className="min-w-0">
          <h3 className="text-xl font-semibold break-words">{person.name}</h3>
          <p className="break-words text-muted-foreground">{person.email}</p>
          <Badge className="mt-2">{ACCESS_ROLES[person.role]}</Badge>
        </div>
      </div>
      {person.profile &&
        groups.map((group) => (
          <section key={group.title} className="rounded-xl border p-6">
            <h3 className="mb-4 font-semibold">{group.title}</h3>
            <dl className="grid gap-4 sm:grid-cols-2">
              {group.fields.map(({ key, label }) => (
                <div key={key}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-words">
                    <DisplayValue value={formatDateField(key, person.profile?.[key])} />
                  </dd>
                </div>
              ))}
              {group.title === "Address" && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">
                    Full address
                  </dt>
                  <dd>
                    <DisplayValue value={person.fullAddress} />
                  </dd>
                </div>
              )}
            </dl>
          </section>
        ))}
    </div>
  )
}
