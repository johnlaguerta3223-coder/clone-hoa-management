import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  FileText,
  Settings,
  GraduationCap,
  ClipboardCheck,
  UserRound,
} from "lucide-react"
import { type AccessRole } from "@/lib/access-control"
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

const visibleNavigation = new Set([
  "/accounts",
  "/terms-and-conditions",
  "/access-roles",
  "/profile",
])

export function sidebarNavigation(accessRole: AccessRole) {
  return [
    baseNavigation[0],
    ...navigationFor(accessRole).filter((item) => visibleNavigation.has(item.href)).map((item) => ({
      ...item,
      icon: item.href.includes("report")
        ? FileText
        : item.group === "Manage System"
          ? Settings
          : item.href.includes("teacher") || item.href.includes("advisory")
            ? GraduationCap
            : item.href.includes("clearance") || item.href.includes("records")
              ? ClipboardCheck
              : item.href.includes("profile")
                ? UserRound
                : Users,
    })),
    ...(accessRole === 1 ? [baseNavigation[1]] : []),
  ]
}
