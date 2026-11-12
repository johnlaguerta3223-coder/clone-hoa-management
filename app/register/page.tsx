import Image from "next/image"

import { RegistrationForm } from "@/components/common/registration-form"

export default function RegisterPage() {
  return (
    <main className="min-h-svh px-4 py-8 sm:px-6 lg:py-12">
      {/* <div className="mx-auto grid max-w-7xl gap-10">
        <header className="flex items-center justify-center gap-3 text-center">
          <div className="relative z-10 flex items-center gap-3">
            <Image
              src="/logo.jpg"
              alt="Student Wellbeing logo"
              width={80}
              height={80}
              className="size-16 lg:size-25 rounded-full object-cover shadow-sm border-4 border-primary"
              draggable={false}
            />
            <div className="flex flex-col items-start">
              <p className="text-sm lg:text-xl font-semibold">St. Agnes Academy of Caloocan</p>
              <p className="-mt-1 text-lg lg:text-4xl font-bold uppercase">Student Wellbeing</p>
              <p className="-mt-2 text-sm lg:text-xl">
                Management System
              </p>
            </div>
          </div>
        </header>
        <RegistrationForm />
      </div> */}
    </main>
  )
}
