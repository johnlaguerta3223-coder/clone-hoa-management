"use client"

import { useRef, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function RecordDialog({
  title,
  description,
  footer,
  children,
  onClose,
  busy = false,
}: {
  description: string
  footer?: ReactNode
  title: string
  children: ReactNode
  onClose: () => void
  busy?: boolean
}) {
  const previousFocus = useRef<HTMLElement | null>(null)

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={() => {
          previousFocus.current = document.activeElement as HTMLElement | null
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (previousFocus.current?.isConnected) previousFocus.current.focus()
        }}
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault()
        }}
        onInteractOutside={(event) => event.preventDefault()}
        className="max-h-[85dvh] gap-0 overflow-x-hidden overflow-y-auto p-0 text-sm sm:max-w-2xl"
      >
        <DialogHeader className="relative gap-2 p-5 pr-14">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3"
              aria-label="Close dialog"
              disabled={busy}
            >
              <X />
            </Button>
          </DialogClose>
        </DialogHeader>
        <div className="px-5 pb-5">{children}</div>
        <DialogFooter>
          {footer ?? (
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={busy}>
                Close
              </Button>
            </DialogClose>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
