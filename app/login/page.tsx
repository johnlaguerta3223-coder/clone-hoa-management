import Image from "next/image"

import { LoginForm } from "@/components/common/login-form"
import { Floating3DParticles } from "@/components/ui/floating-3d-particles"
import { AuroraText } from "@/components/ui/aurora-text"

export default function Page() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-[#f3f5fa] px-4 py-8 sm:px-8 dark:bg-[#17151d]">
      <span className="absolute -top-24 -left-20 size-120 rounded-full bg-[#e5eaf5] dark:bg-white/3" />
      <span className="absolute -right-24 -bottom-28 size-120 rounded-full bg-[#f8d9e9]/70 dark:bg-primary/5" />

      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-[1.75rem] bg-card shadow-[0_24px_80px_rgba(50,57,94,0.16)] lg:grid-cols-[1.06fr_0.94fr] dark:border-white/8">
        <div className="relative hidden min-h-[650px] flex-col overflow-hidden lg:flex">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
            <Floating3DParticles color="#3700b8" quantity={400} />
            <div className="relative z-10 flex items-center gap-2 text-center">
              <Image
                src="/logo.svg"
                alt="logo"
                width={200}
                height={200}
                className="size-22 rounded-full border-4 border-primary object-fill object-top"
                draggable={false}
              />
              <div className="flex flex-col justify-start items-start">
                <AuroraText className="text-7xl font-black tracking-widest">
                  UHVHAI
                </AuroraText>
                <h2 className="text-2xl font-bold tracking-widest">
                  HOA MANAGEMENT SYSTEM
                </h2>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[620px] items-center justify-center bg-card px-6 py-12 sm:px-12 lg:min-h-[650px]">
          <LoginForm className="w-full max-w-sm" />
        </div>
      </section>
    </main>
  )
}
