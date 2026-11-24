"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Building2,
  Check,
  CheckCircle2,
  Info,
  LoaderCircle,
  MapPin,
  Printer,
  Save,
  ShieldAlert,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import type { SystemSettings } from "@/lib/system-settings"
import { requestJson } from "@/services/api-client"

export function SystemSettingsClient({
  initialSettings,
  userRole,
}: {
  initialSettings: SystemSettings
  userRole: number
}) {
  const router = useRouter()
  const isRoot = userRole === 1

  const [settings, setSettings] = useState<SystemSettings>(initialSettings)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isRoot || saving) return

    setSaving(true)
    setError("")
    setSuccess(false)

    try {
      await requestJson<{ success: boolean; settings: SystemSettings }>(
        "/api/system-settings",
        {
          method: "PATCH",
          body: JSON.stringify(settings),
        },
        "Failed to update settings"
      )
      setSuccess(true)
      router.refresh()
      setTimeout(() => setSuccess(false), 4000)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save system settings"
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      {!isRoot && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <ShieldAlert className="size-4 shrink-0 text-amber-600" />
          <span>
            Only Root / Developer accounts can modify system identity and printer configuration.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* System Identity Card */}
        <Card className="rounded-2xl shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="size-5 text-primary" />
              <CardTitle className="text-base font-bold">
                System &amp; Association Branding
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configure the name and header displayed in the navigation, mobile terminals, and printed official receipts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="system_name">
                  System Name / Abbreviation
                </FieldLabel>
                <Input
                  id="system_name"
                  value={settings.system_name}
                  disabled={!isRoot || saving}
                  required
                  placeholder="e.g. UHVHAI"
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, system_name: e.target.value }))
                  }
                />
                <FieldDescription className="text-[11px]">
                  Header name on the receipt and terminal app (e.g. UHVHAI).
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="sub_name">
                  Full Homeowners Subdivision Name
                </FieldLabel>
                <Input
                  id="sub_name"
                  value={settings.sub_name}
                  disabled={!isRoot || saving}
                  placeholder="e.g. United Homeowners of Vista Verde"
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, sub_name: e.target.value }))
                  }
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="association_name">
                  Association / Organization Name
                </FieldLabel>
                <Input
                  id="association_name"
                  value={settings.association_name}
                  disabled={!isRoot || saving}
                  placeholder="e.g. Executive Village Association Inc."
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      association_name: e.target.value,
                    }))
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="address">Barangay / City Address</FieldLabel>
                <Input
                  id="address"
                  value={settings.address}
                  disabled={!isRoot || saving}
                  placeholder="e.g. Barangay 173, Caloocan City"
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, address: e.target.value }))
                  }
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="currency_symbol">Currency Symbol</FieldLabel>
              <Input
                id="currency_symbol"
                value={settings.currency_symbol}
                disabled={!isRoot || saving}
                className="w-28 font-mono font-bold"
                placeholder="PHP"
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    currency_symbol: e.target.value,
                  }))
                }
              />
            </Field>
          </CardContent>
        </Card>

        {/* Thermal Printer Settings Card */}
        <Card className="rounded-2xl shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Printer className="size-5 text-primary" />
              <CardTitle className="text-base font-bold">
                Transaction Terminal Printer Setup
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configure how the mobile terminal prints official receipts when collectors confirm monthly dues payments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="printer_type">Printer Interface</FieldLabel>
                <select
                  id="printer_type"
                  value={settings.printer_type}
                  disabled={!isRoot || saving}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      printer_type: e.target.value as SystemSettings["printer_type"],
                    }))
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="browser">
                    Direct Browser Print (Standard / AirPrint / Mopria / WebPrint)
                  </option>
                  <option value="escpos_bluetooth">
                    Bluetooth ESC/POS Thermal Printer
                  </option>
                  <option value="escpos_usb">USB OTG ESC/POS Printer</option>
                  <option value="escpos_network">
                    Wi-Fi / Network ESC/POS Printer (LAN / IP)
                  </option>
                </select>
                <FieldDescription className="text-[11px]">
                  Select the thermal printer connection type for collector handsets.
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="printer_paper_width">
                  Paper Roll Width
                </FieldLabel>
                <select
                  id="printer_paper_width"
                  value={settings.printer_paper_width}
                  disabled={!isRoot || saving}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      printer_paper_width: e.target
                        .value as SystemSettings["printer_paper_width"],
                    }))
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="58mm">58mm (2-inch standard portable roll)</option>
                  <option value="80mm">80mm (3-inch wide pos roll)</option>
                </select>
                <FieldDescription className="text-[11px]">
                  58mm is the standard portable mobile belt printer width.
                </FieldDescription>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="printer_target">
                  Target Device Name / Address / IP (Optional)
                </FieldLabel>
                <Input
                  id="printer_target"
                  value={settings.printer_target || ""}
                  disabled={!isRoot || saving}
                  placeholder="e.g. MPT-II, POS-58, or 192.168.1.200"
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      printer_target: e.target.value,
                    }))
                  }
                />
                <FieldDescription className="text-[11px]">
                  Device identifier or IP address if using direct network or Bluetooth pair.
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="auto_direct_print">
                  Direct Print on Confirmation
                </FieldLabel>
                <div className="pt-2 flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      id="auto_direct_print"
                      checked={settings.auto_direct_print}
                      disabled={!isRoot || saving}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          auto_direct_print: e.target.checked,
                        }))
                      }
                      className="size-4 rounded border-input text-primary focus:ring-primary"
                    />
                    <span>Automatically trigger print dialog on transaction confirm</span>
                  </label>
                </div>
                <FieldDescription className="text-[11px]">
                  When checked, the terminal opens the native print dialog immediately upon recording.
                </FieldDescription>
              </Field>
            </div>
          </CardContent>
        </Card>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3.5 py-3 text-xs text-destructive font-medium"
          >
            {error}
          </p>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-300 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>Settings saved successfully. Terminal and receipts are updated.</span>
          </div>
        )}

        {isRoot && (
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="h-10 px-6 gap-2 rounded-xl font-semibold shadow-xs"
            >
              {saving ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {saving ? "Saving..." : "Save System Settings"}
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
