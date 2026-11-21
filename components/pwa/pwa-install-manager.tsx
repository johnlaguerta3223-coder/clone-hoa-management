"use client"

import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

/**
 * Registers the PWA Service Worker and displays a clean, dismissible
 * "Install App" prompt on both mobile and desktop browsers when eligible.
 */
export function PwaInstallManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    // Check if already running as installed standalone PWA
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    if (isStandalone) {
      setInstalled(true)
    }

    // Register service worker for mobile & desktop PWA installability
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((err) => {
          console.warn("SW registration failed:", err)
        })
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      )
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!deferredPrompt) return
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === "accepted") {
        setInstalled(true)
      }
      setDeferredPrompt(null)
    } catch {
      setDeferredPrompt(null)
    }
  }

  if (installed || dismissed || !deferredPrompt) {
    return null
  }

  return (
    <div className="fixed right-3 bottom-3 z-50 flex items-center gap-2 rounded-2xl border bg-background/95 p-2.5 pl-3.5 shadow-lg backdrop-blur print:hidden">
      <div className="text-xs leading-tight">
        <p className="font-semibold text-foreground">Install UHVHAI App</p>
        <p className="text-[11px] text-muted-foreground">
          Quick access on mobile &amp; desktop
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        className="h-8 gap-1.5 rounded-xl px-3 text-xs font-semibold"
        onClick={handleInstall}
      >
        <Download className="size-3.5" />
        Install
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="size-7 rounded-lg"
        aria-label="Dismiss install prompt"
        onClick={() => setDismissed(true)}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}
