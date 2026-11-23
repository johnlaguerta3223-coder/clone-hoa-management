"use client"

import { LoaderCircle, LogOut, Monitor, Smartphone } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function DesktopLock({
  systemName,
  collectorName,
  signingOut,
  onSignOut,
}: {
  systemName: string
  collectorName: string
  signingOut: boolean
  onSignOut: () => void
}) {
  return (
    <main className="hidden min-h-svh items-center justify-center bg-muted/30 p-6 sm:flex print:hidden">
      <Card className="w-full max-w-md text-center [--card-spacing:--spacing(6)]">
        <CardHeader className="justify-items-center">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Monitor className="size-10" />
            <span className="text-2xl">→</span>
            <Smartphone className="size-10 text-primary" />
          </div>
          <CardTitle className="mt-2 text-lg font-semibold">
            Mobile Terminal Only
          </CardTitle>
          <CardDescription className="text-sm">
            The {systemName} transaction terminal is optimized for mobile
            devices with thermal printer support. Please open this page on your
            collector smartphone.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Badge variant="secondary">Signed in as {collectorName}</Badge>
          <Button
            variant="outline"
            className="w-full"
            disabled={signingOut}
            onClick={onSignOut}
          >
            {signingOut ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <LogOut />
            )}
            Sign out
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
