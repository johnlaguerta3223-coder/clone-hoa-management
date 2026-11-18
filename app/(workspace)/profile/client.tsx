"use client"
import { DisplayValue } from "@/components/ui/display-value"
import { Avatar } from "@/components/workspace/avatar"
import { useState } from "react"
import { IdCard } from "lucide-react"
import { ACCESS_ROLES, type AccessRole } from "@/lib/access-control"
import { type ProfileDetails } from "@/lib/profile"
import { Button } from "@/components/ui/button"
import { EditorMessages, useRecordEditor } from "@/components/workspace/editor"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { ChangePasswordDialog } from "@/components/workspace/change-password-dialog"
import { requestJson } from "@/services/api-client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function PageClient({
  userId,
  profile,
  role,
  userName,
  email,
  canEdit = true,
}: {
  userId: string
  profile: ProfileDetails
  role: AccessRole
  userName: string
  email: string
  canEdit?: boolean
}) {
  const state = useRecordEditor<ProfileDetails>("profile")
  const accountDetails = [
    { label: "Name", value: profile.full_name || userName },
    { label: "Email", value: email },
    { label: "Username", value: profile.username || "Not set" },
    { label: "Access role", value: ACCESS_ROLES[role] },
  ]
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [infoBusy, setInfoBusy] = useState(false)
  const [infoError, setInfoError] = useState("")
  async function updateInfo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setInfoBusy(true)
    setInfoError("")
    try {
      await requestJson(
        "/api/profile/account",
        {
          method: "POST",
          body: JSON.stringify(
            Object.fromEntries(new FormData(event.currentTarget))
          ),
        },
        "Unable to update account information."
      )
      setInfoOpen(false)
      window.location.reload()
    } catch (error) {
      setInfoError(
        error instanceof Error
          ? error.message
          : "Unable to update account information."
      )
    } finally {
      setInfoBusy(false)
    }
  }
  return (
    <section className="grid gap-6">
      <EditorMessages error={state.error} success={state.success} />
      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-6">
        <Avatar
          name={profile.full_name || userName}
          className="size-12 text-lg lg:size-24 lg:text-3xl"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold break-words lg:text-xl">
            {profile.full_name || userName}
          </h2>
          <Badge className="text-xs">{ACCESS_ROLES[role]}</Badge>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-6">
        <Label className="mb-5 text-base font-bold uppercase">
          <IdCard className="size-4" />
          Account information
        </Label>
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {accountDetails.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 text-sm font-semibold break-words">
                <DisplayValue value={item.value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {canEdit && (
        <div className="grid gap-4 rounded-xl border bg-card p-6">
          <Label className="text-base font-bold uppercase">
            Account information
          </Label>
          <Button
            type="button"
            className="w-fit"
            onClick={() => setInfoOpen(true)}
          >
            Change information
          </Button>
        </div>
      )}
      {infoOpen && (
        <Dialog open onOpenChange={(open) => !infoBusy && setInfoOpen(open)}>
          <DialogContent showCloseButton={!infoBusy}>
            <DialogHeader>
              <DialogTitle>Change information</DialogTitle>
              <DialogDescription>
                Only your name, email, and username can be changed.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={updateInfo} className="grid gap-4">
              <input
                className="h-10 rounded-md border bg-background px-3 text-sm"
                name="name"
                placeholder="Name"
                defaultValue={profile.full_name || userName}
                required
              />
              <input
                className="h-10 rounded-md border bg-background px-3 text-sm"
                name="email"
                type="email"
                placeholder="Email"
                defaultValue={email}
                required
              />
              <input
                className="h-10 rounded-md border bg-background px-3 text-sm"
                name="username"
                placeholder="Username"
                defaultValue={profile.username || ""}
                required
                pattern="^[A-Za-z0-9._\-]+$"
              />
              {infoError && (
                <p className="text-sm text-destructive">{infoError}</p>
              )}
              <Button disabled={infoBusy}>
                {infoBusy ? "Saving…" : "Save changes"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
      {canEdit && (
        <div className="grid gap-4 rounded-xl border bg-card p-6">
          <Label className="text-base font-bold uppercase">
            Change password
          </Label>
          <Button
            type="button"
            className="w-fit"
            onClick={() => setPasswordOpen(true)}
          >
            Change password
          </Button>
        </div>
      )}
      {passwordOpen && (
        <ChangePasswordDialog
          person={{ id: userId, name: profile.full_name || userName }}
          onClose={() => setPasswordOpen(false)}
        />
      )}
    </section>
  )
}
