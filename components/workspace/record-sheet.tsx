"use client"

import { useRef, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export function RecordSheet({
  title,
  description,
  footer,
  children,
  onClose,
  busy = false,
  fullScreen = true,
}: {
  description: string
  footer?: ReactNode
  title: string
  children: ReactNode
  onClose: () => void
  busy?: boolean
  fullScreen?: boolean
}) {
  const previousFocus = useRef<HTMLElement | null>(null)

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <SheetContent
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
        side="bottom"
        className={
          fullScreen
            ? "inset-0 gap-0 overflow-hidden rounded-none border-0 p-0 text-sm data-[side=bottom]:h-dvh"
            : "gap-0 overflow-hidden p-0 text-sm data-[side=bottom]:max-h-[90dvh]"
        }
      >
        <SheetHeader className="relative gap-2 p-5 pr-14">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3"
              aria-label="Close sheet"
              disabled={busy}
            >
              <X />
            </Button>
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {children}
        </div>
        <SheetFooter className="shrink-0 border-t sm:flex-row sm:justify-end">
          {footer ?? (
            <SheetClose asChild>
              <Button type="button" variant="ghost" disabled={busy}>
                Close
              </Button>
            </SheetClose>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
