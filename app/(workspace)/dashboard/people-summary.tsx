"use client"

import { useState } from "react"
import {
  Check,
  ChevronsUpDown,
  GraduationCap,
  ShieldCheck,
  User2,
  Users,
  Users2,
} from "lucide-react"
import { Command } from "cmdk"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { type summarizePeople } from "@/lib/dashboard-summary"
import { Label } from "@/components/ui/label"
import { NumberTicker } from "@/components/ui/number-ticker"

export function PeopleSummary({
  summary,
  showAccountTotals,
  scoped = false,
}: {
  summary: ReturnType<typeof summarizePeople>
  showAccountTotals: boolean
  scoped?: boolean
}) {
  const [sectionId, setSectionId] = useState("all")
  const [open, setOpen] = useState(false)
  const selectedSection = summary.sections.find(
    (section) => section.id === sectionId
  )
  const count =
    scoped || sectionId === "all"
      ? summary.students
      : (summary.sections.find((section) => section.id === sectionId)?.count ??
        0)
  const cards = [
    {
      label: scoped ? "Students in my advisory sections" : "Total students",
      count,
      icon: GraduationCap,
    },
    ...(showAccountTotals
      ? [
        { label: "Total staff", count: summary.staff, icon: Users },
        { label: "Total admins", count: summary.admins, icon: ShieldCheck },
      ]
      : []),
  ]
  return (
    <section aria-label="Account totals" className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Label className="uppercase font-bold text-base">
          <Users2 className="size-4" />
          {scoped ? "My advisory class" : "School population"}
        </Label>
        {!scoped && (
          <div className="flex max-w-full flex-wrap items-center gap-2 text-sm">
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  aria-label={`${selectedSection?.label ?? "All Students"}`}
                  className="h-9 w-full justify-between sm:w-80"
                >
                  <span className="truncate">
                    {selectedSection?.label ?? "All Students"}
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[var(--radix-popover-trigger-width)] gap-0 p-0"
              >
                <Command label="Student section">
                  <Command.Input
                    placeholder="Search sections…"
                    aria-label="Search student sections"
                    className="h-10 w-full border-b bg-transparent px-3 text-sm outline-none"
                  />
                  <Command.List className="max-h-64 overflow-y-auto p-1">
                    <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No sections found.
                    </Command.Empty>
                    {[
                      { id: "all", label: "All sections" },
                      ...summary.sections,
                    ].map((section) => (
                      <Command.Item
                        key={section.id}
                        value={section.id}
                        keywords={[section.label]}
                        onSelect={() => {
                          setSectionId(section.id)
                          setOpen(false)
                        }}
                        className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                      >
                        <Check
                          aria-hidden="true"
                          className={`size-4 shrink-0 ${sectionId === section.id ? "opacity-100" : "opacity-0"}`}
                        />
                        <span>{section.label}</span>
                      </Command.Item>
                    ))}
                  </Command.List>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border bg-card p-5 shadow-sm flex items-center justify-between"
          >
            <span className="mb-4 grid size-15 place-items-center rounded-xl bg-primary/10 text-primary">
              <card.icon className="size-8" />
            </span>
            <span className="flex flex-col items-end">
              <NumberTicker  className="text-3xl font-bold" value={card.count} />
              <p className="mt-1 text-xs text-muted-foreground">{card.label}</p>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
