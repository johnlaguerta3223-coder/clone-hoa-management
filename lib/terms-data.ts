import "server-only"
import { getAdminDatabase } from "@/lib/firebase-admin"
import type { Terms } from "@/lib/terms"

export async function loadTerms(): Promise<Terms | null> {
  const value = (await getAdminDatabase().ref("terms/current").get()).val()
  if (!value?.version || !value?.title || !value?.content) return null
  return {
    version: value.version,
    title: value.title,
    content: value.content,
    published_at: value.published_at,
  }
}
