"use client"

import { Avatar } from "@/components/workspace/avatar"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { LogOut, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { signOutStudent } from "@/services/auth-service"
import { Badge } from "../../ui/badge"

export function ProfileMenu({
  name,
  roleLabel,
  email,
}: {
  name: string
  roleLabel: string
  email?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function logout() {
    setBusy(true)
    setError("")
    try {
      await signOutStudent()
      router.replace("/login")
      router.refresh()
    } catch {
      setError("Unable to sign out. Please try again.")
      setBusy(false)
    }
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span className="flex cursor-pointer items-center gap-2 rounded-full">
          <Avatar name={name} />
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        <div className="px-2 pb-3">
          <p className="truncate font-medium text-sm">{name}</p>
          {email && (
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          )}
          <Badge className="text-xs">{roleLabel}</Badge>
        </div>
        <Button
          asChild
          variant="ghost"
          className="h-9 w-full justify-start"
          onClick={() => setOpen(false)}
        >
          <Link href="/profile">
            <UserRound /> My profile
          </Link>
        </Button>
        <Button
          variant="ghost"
          className="-mt-4 h-9 w-full justify-start text-destructive"
          disabled={busy}
          onClick={logout}
        >
          <LogOut />
          {busy ? "Signing out…" : "Sign out"}
        </Button>
        {error && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {error}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
