import {
  LayoutDashboard,
  Users,
  UserRound,
  House,
  CreditCard,
  FileBarChart2,
  Wallet,
} from "lucide-react"
import {
  canAccess,
  type AccessRole,
  type PermissionMatrix,
} from "@/lib/access-control"
import { navigationFor } from "@/lib/workspace"

const dashboardNav = {
  title: "Dashboard",
  href: "/dashboard",
  permission: "dashboard" as const,
  group: "Core Modules",
  icon: LayoutDashboard,
}

export function sidebarNavigation(
  accessRole: AccessRole,
  matrix?: PermissionMatrix
) {
  return [
    ...(canAccess(accessRole, dashboardNav.permission, "page", matrix)
      ? [dashboardNav]
      : []),
    ...navigationFor(accessRole, matrix).map((item) => ({
      ...item,
      icon: item.href.includes("reports")
        ? FileBarChart2
        : item.href.includes("profile")
          ? UserRound
          : item.href.includes("expenses")
            ? Wallet
            : item.href.includes("payment-record")
              ? CreditCard
              : item.href.includes("residence")
                ? House
                : Users,
    })),
  ]
}
