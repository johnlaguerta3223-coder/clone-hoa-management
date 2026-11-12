import Link from "next/link"
import { ShieldX } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export default function ForbiddenPage() {
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <Card className="w-full max-w-md border-destructive/20">
        <CardContent className="grid justify-items-center gap-4 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
            <ShieldX className="size-7" aria-hidden="true" />
          </span>
          <div className="grid gap-2">
            <p className="text-sm font-medium text-destructive">
              403 · Forbidden
            </p>
            <h1 className="text-2xl font-semibold">
              You cannot access this page
            </h1>
            <p className="text-sm text-muted-foreground">
              Your access role does not include permission for this page.
            </p>
          </div>
          <Link
            className={cn(buttonVariants({ size: "lg" }), "mt-2")}
            href="/dashboard"
          >
            Return to dashboard
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
