import Image from "next/image"

import { LoginForm } from "@/components/common/login-form"
import { Floating3DParticles } from "@/components/ui/floating-3d-particles"
import { AuroraText } from "@/components/ui/aurora-text"

export default function RegisterPage() {
  return (
    <main className="grid h-screen w-screen grid-cols-1 lg:grid-cols-2">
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
            <div className="flex flex-col items-start justify-start">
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
        <LoginForm className="w-full max-w-sm" defaultMode="register" />
      </div>
    </main>
  )
}
