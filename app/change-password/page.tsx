import type { Metadata } from "next"
import { ChangePasswordForm } from "@/components/common/change-password-form"
import Image from "next/image"

export const metadata: Metadata = {
  title: "Change password | Student Wellbeing",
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
            src="/logo.jpg"
            alt="Student Wellbeing logo"
            width={70}
            height={70}
            className="rounded-full object-cover shadow-sm border-4 border-primary"
            draggable={false}
          />
          <div className="flex flex-col items-start">
            <p className="text-md font-semibold">St. Agnes Academy of Caloocan</p>
            <p className="-mt-1 text-2xl font-bold uppercase">Student Wellbeing</p>
            <p className="-mt-2 text-muted-foreground text-lg">
              Management System
            </p>
          </div>
        </div>
        <h1 className="mb-2 text-2xl font-semibold mt-6">Change password</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Choose a new password for your account.
        </p>
        <ChangePasswordForm code={typeof oobCode === "string" ? oobCode : ""} />
      </section>
    </main>
  )
}
