"use client"

import { AdvisorySelector } from "@/components/workspace/advisory-selector"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { CirclePlus } from "lucide-react"
import { RegistrationForm } from "@/components/common/registration-form"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { requestJson } from "@/services/api-client"
import {
  normalizeRegistrationDraft,
  type RegistrationDraft,
} from "@/services/registration-service"
import { type WorkspaceData } from "@/lib/workspace"
import { schoolSectionLabel } from "@/components/workspace/school-helpers"

export function AddAccountSheet({
  module,
  label,
  data,
}: {
  module: string
  label: string
  data: WorkspaceData
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const [sections, setSections] = useState<string[]>([])
  const router = useRouter()
  async function create(draft: RegistrationDraft) {
    const registration = normalizeRegistrationDraft(draft)
    const { school_id_number, ...employeeRegistration } = registration
    setBusy(true)
    try {
      await requestJson(
        `/api/management/${module}`,
        {
          method: "POST",
          body: JSON.stringify({
            registration:
              module === "manage-students"
                ? registration
                : {
                    ...employeeRegistration,
                    employee_number: school_id_number,
                  },
            advisory_sections: sections,
          }),
        },
        "Unable to create account."
      )
      setOpen(false)
      setSuccess(true)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(value) => {
          if (busy) return
          if (value) {
            setSections([])
            setSuccess(false)
          }
          setOpen(value)
        }}
      >
        <SheetTrigger asChild>
          <Button className="h-9 w-fit" disabled={busy}>
            <CirclePlus />
            Add {label}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="overflow-hidden rounded-none data-[side=bottom]:h-dvh"
          showCloseButton={!busy}
        >
          <SheetHeader className="mx-auto w-full max-w-5xl shrink-0 pr-14">
            <SheetTitle>Add {label}</SheetTitle>
            <SheetDescription>
              Complete the steps to create an account. Email is automatically
              verified; no verification code is needed.
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="min-h-0 flex-1">
            <div className="mx-auto w-full max-w-5xl px-4 pb-6">
              {open && (
                <RegistrationForm
                  accountLabel={label}
                  identifierLabel={
                    module === "manage-students"
                      ? "Student Number"
                      : "Employee Number"
                  }
                  onCreate={create}
                  schoolReview={
                    module === "manage-students"
                      ? undefined
                      : [
                          [
                            "Advisory sections",
                            sections.map(schoolSectionLabel(data)).join(", ") ||
                              "None",
                          ],
                        ]
                  }
                  schoolContent={
                    module === "manage-students" ? undefined : (
                      <section className="grid gap-4 rounded-xl border p-5">
                        <h3 className="font-semibold">School assignment</h3>
                        {module === "manage-teachers" ? (
                          <>
                            <p>Select advisory sections (optional).</p>
                            <AdvisorySelector
                              data={data}
                              value={sections}
                              onChange={setSections}
                            />
                          </>
                        ) : (
                          <p>
                            No class assignment is required for this account.
                          </p>
                        )}
                      </section>
                    )
                  }
                />
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
      {success && (
        <p role="status" className="text-sm text-primary">
          Account created successfully. Email is automatically verified.
        </p>
      )}
    </>
  )
}
