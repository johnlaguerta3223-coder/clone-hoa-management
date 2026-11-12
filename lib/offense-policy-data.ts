import "server-only"
import { cache } from "react"
import { getAdminDatabase } from "@/lib/firebase-admin"
import { DEFAULT_OFFENSE_ACTIONS, type OffensePolicy } from "@/lib/offenses"
export const loadOffensePolicy = cache(async (): Promise<OffensePolicy> => {
  const data = (await getAdminDatabase().ref("offense_policy").get()).val()
  return {
    actions: DEFAULT_OFFENSE_ACTIONS.map((fallback, index) =>
      typeof data?.actions?.[index] === "string" && data.actions[index].trim()
        ? data.actions[index]
        : fallback
    ),
  }
})
