import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  Settings,
  UserRound,
  House,
  CreditCard,
  Archive,
  Megaphone,
  ClipboardList,
  Printer,
  Wallet,
} from "lucide-react"
import {
  canAccess,
  type AccessRole,
  type PermissionMatrix,
} from "@/lib/access-control"
import { navigationFor } from "@/lib/workspace"

const baseNavigation = [
  {
    title: "Dashboard",
    href: "/dashboard",
    permission: "dashboard" as const,
    icon: LayoutDashboard,
  },
  {
    title: "Access Roles",
    href: "/access-roles",
    permission: "manageAccessRoles" as const,
    icon: ShieldCheck,
  },
]

export function sidebarNavigation(
  accessRole: AccessRole,
  matrix?: PermissionMatrix
) {
  return [
    ...(canAccess(accessRole, baseNavigation[0].permission, "page", matrix)
      ? [baseNavigation[0]]
      : []),
    ...navigationFor(accessRole, matrix).map((item) => ({
      ...item,
      icon:
        item.group === "Manage System"
          ? item.href.includes("system-settings")
            ? Printer
            : Settings
          : item.href.includes("profile")
            ? UserRound
            : item.href.includes("expenses")
              ? Wallet
              : item.href.includes("collector-payments")
                ? ClipboardList
                : item.href.includes("payment-record")
                  ? CreditCard
                  : item.href.includes("announcements")
                    ? Megaphone
                    : item.href.includes("archive-residence")
                      ? Archive
                      : item.href.includes("residence")
                        ? House
                        : Users,
    })),
    ...(canAccess(accessRole, baseNavigation[1].permission, "page", matrix)
      ? [baseNavigation[1]]
      : []),
  ]
}
