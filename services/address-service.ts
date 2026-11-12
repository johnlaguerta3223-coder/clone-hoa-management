import { requestJson } from "@/services/api-client"

export type AddressOption = {
  code: string
  name: string
}

type AddressLevel = "regions" | "provinces" | "cities" | "barangays"

export async function getAddressOptions(level: AddressLevel, parent?: string) {
  const search = new URLSearchParams({ level })
  if (parent) search.set("parent", parent)

  const result = await requestJson<{ options: AddressOption[] }>(
    `/api/addresses?${search}`,
    { method: "GET" },
    "Unable to load address options."
  )

  return result.options
}
