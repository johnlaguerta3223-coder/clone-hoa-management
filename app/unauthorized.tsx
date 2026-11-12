import Link from "next/link"
import { LockKeyhole } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export default function UnauthorizedPage() {
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <Card className="w-full max-w-md">
        <CardContent className="grid justify-items-center gap-4 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <LockKeyhole className="size-7" aria-hidden="true" />
          </span>
          <div className="grid gap-2">
            <h1 className="text-2xl font-semibold">Sign in required</h1>
            <p className="text-sm text-muted-foreground">
              You must sign in with an active account to open this page.
            </p>
          </div>
          <Link
            className={cn(buttonVariants({ size: "lg" }), "mt-2")}
            href="/login"
          >
            Go to sign in
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
