"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Handshake } from "lucide-react"
import { Button } from "@/components/ui/button"
import { requestJson } from "@/services/api-client"
import type { Terms } from "@/lib/terms"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"

const DEFAULT_HOA_TERMS: Terms = {
  version: "default-v1",
  title: "UHVHAI HOA Terms and Conditions",
  content:
    "By registering a Residence account in the UHVHAI HOA Management System, you confirm that the DSHUD NCR Registration No. and account details you provide are accurate and belong to your household.\n\n1. Account Responsibility: You are responsible for maintaining the confidentiality of your username and password.\n2. Accurate Information: Residence records and contact information must be kept accurate for official HOA communications.\n3. Community Policies: Use of this portal is subject to the rules, regulations, and policies of the UHVHAI Homeowners Association.\n4. Data Privacy: Information collected is used strictly for HOA administration, homeowner verification, and community management.",
  published_at: 0,
}

export function RegistrationTerms({
  acceptedVersion,
  onAccept,
  disabled = false,
}: {
  acceptedVersion: string
  onAccept: (version: string) => void
  disabled?: boolean
}) {
  const [terms, setTerms] = useState<Terms>(DEFAULT_HOA_TERMS)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let active = true
    requestJson<{ terms: Terms | null }>(
      "/api/terms",
      { cache: "no-store" },
      "Unable to load the agreement."
    )
      .then(({ terms: loadedTerms }) => {
        if (active && loadedTerms) {
          setTerms(loadedTerms)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const isAccepted = Boolean(terms && acceptedVersion === terms.version)

  return (
    <div className="space-y-3 rounded-lg border bg-accent p-3.5">
      <div className="flex items-start gap-2.5">
        <Checkbox
          id="accept-terms"
          disabled={disabled || loading}
          checked={isAccepted}
          onCheckedChange={(checked) =>
            onAccept(checked === true ? terms.version : "")
          }
          className="mt-0.5"
        />
        <div className="grid gap-1 text-xs leading-relaxed">
          <Label
            htmlFor="accept-terms"
            className="cursor-pointer text-xs font-normal leading-relaxed"
          >
            I have read and agree to the{" "}
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  disabled={loading}
                  className="font-semibold text-primary underline underline-offset-4 hover:text-primary/80"
                >
                  Terms and Conditions
                </button>
              </DialogTrigger>

              <DialogContent className="flex h-[80svh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                <DialogHeader className="shrink-0 border-b p-5 pr-12">
                  <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Handshake className="size-5" />
                    {terms.title}
                  </DialogTitle>
                  <DialogDescription>
                    Please read these terms and conditions before registering
                    your residence account.
                  </DialogDescription>
                </DialogHeader>

                <ScrollArea className="min-h-0 flex-1 px-5 py-4">
                  <div className="pr-4 text-xs leading-7 break-words whitespace-pre-wrap">
                    {terms.content}
                  </div>
                </ScrollArea>

                <DialogFooter className="shrink-0 border-t p-4 sm:justify-between">
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => setOpen(false)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => {
                      onAccept(terms.version)
                      setOpen(false)
                    }}
                  >
                    I Agree <Handshake className="size-4" />
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            .
          </Label>
        </div>
      </div>
    </div>
  )
}
