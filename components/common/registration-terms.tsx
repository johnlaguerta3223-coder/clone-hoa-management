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
import { Label } from "../ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"

export function RegistrationTerms({
  acceptedVersion,
  onAccept,
}: {
  acceptedVersion: string
  onAccept: (version: string) => void
}) {
  const [terms, setTerms] = useState<Terms | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    requestJson<{ terms: Terms | null }>(
      "/api/terms",
      { cache: "no-store" },
      "Unable to load the agreement."
    )
      .then(({ terms }) => {
        if (active) setTerms(terms)
      })
      .catch((error) => {
        if (active)
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load the agreement."
          )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [attempt])
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <Dialog>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            disabled={loading || !terms}
          >
            View Terms and Service Agreement
          </Button>
        </DialogTrigger>

        <DialogContent className="flex h-[85svh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="shrink-0 p-5 pr-12">
            <DialogTitle className="flex shrink-0 items-center gap-2 pr-8 text-xl font-semibold">
              <Handshake className="size-5" />
              {terms?.title}
            </DialogTitle>
            <DialogDescription className="shrink-0 text-sm">
              Please read this agreement before creating your account.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="min-h-0 flex-1 px-5 pb-5">
            <div className="pr-4 text-sm leading-6 break-words whitespace-pre-wrap">
              {terms?.content}
            </div>
          </ScrollArea>
          <DialogFooter className="shrink-0" showCloseButton />
        </DialogContent>
      </Dialog>
      {loading ? (
        <p role="status" className="text-sm">
          Loading agreement...
        </p>
      ) : error || !terms ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {error ||
              "The school has not published an agreement yet. Please try registering later."}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true)
              setError("")
              setAttempt((n) => n + 1)
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}
      <Label className="flex items-start gap-2 text-sm">
        <Checkbox
          checked={Boolean(terms && acceptedVersion === terms.version)}
          onCheckedChange={(checked) =>
            onAccept(checked && terms ? terms.version : "")
          }
        />
        I understand and agree to the Terms and Service Agreement.
      </Label>
    </div>
  )
}
