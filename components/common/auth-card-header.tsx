import Image from "next/image"
import { House } from "lucide-react"

import {
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { AnimatedThemeToggler } from "@/components/layout/animated-theme-toggler"

export function AuthCardHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <CardHeader className="text-start flex flex-col relative">
      <div className="relative z-10 flex items-center gap-3 lg:hidden">
        <Image
          src="/logo.svg"
          alt="UHVHAI logo"
          width={200}
          height={200}
          className="size-22 rounded-full border-2 border-primary bg-white object-contain object-center"
          draggable={false}
        />
      </div>
      <p className="mt-3 mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
        <House className="inline-block size-4" />
        {eyebrow}
      </p>
      <CardTitle>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      </CardTitle>
      <CardDescription className="text-sm leading-4">
        {description}
      </CardDescription>
      <CardAction className="absolute top-3 right-3">
        <AnimatedThemeToggler />
      </CardAction>
    </CardHeader>
  )
}
