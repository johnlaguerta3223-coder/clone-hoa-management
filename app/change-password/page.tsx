import type { Metadata } from "next"
import { ChangePasswordForm } from "@/components/common/change-password-form"
import Image from "next/image"

export const metadata: Metadata = {
  title: "Change password | UHVHAI HOA Management System",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ oobCode?: string | string[] }>
}) {
  const { oobCode } = await searchParams
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
        <div className="relative z-10 flex items-center gap-3">
          <Image
            src="/logo.svg"
            alt="UHVHAI logo"
            width={70}
            height={70}
            className="rounded-full border-4 border-primary object-cover shadow-sm"
            draggable={false}
          />
          <div className="flex flex-col items-start">
            <p className="text-2xl font-bold uppercase">UHVHAI</p>
            <p className="text-sm text-muted-foreground">
              HOA Management System
            </p>
          </div>
        </div>
        <h1 className="mt-6 mb-2 text-2xl font-semibold">Change password</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Choose a new password for your account.
        </p>
        <ChangePasswordForm code={typeof oobCode === "string" ? oobCode : ""} />
      </section>
    </main>
  )
}
