const PSGC_API_URL = "https://psgc.cloud/api/v2"
const NIR_CODE = "1800000000"
const NIR_PROVINCES: AddressOption[] = [
  { code: "0604500000", name: "Negros Occidental" },
  { code: "0704600000", name: "Negros Oriental" },
  { code: "0706100000", name: "Siquijor" },
]

type AddressLevel = "regions" | "provinces" | "cities" | "barangays"

type PsgcItem = {
  code?: unknown
  name?: unknown
  province?: unknown
}

type AddressOption = {
  code: string
  name: string
}

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

function isPsgcCode(value: string) {
  return /^\d{10}$/.test(value)
}

function unwrapItems(payload: unknown): PsgcItem[] {
  if (Array.isArray(payload)) return payload as PsgcItem[]

  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return payload.data as PsgcItem[]
  }

  return []
}

function normalizeOptions(items: PsgcItem[]): AddressOption[] {
  return items
    .filter(
      (item): item is PsgcItem & { code: string; name: string } =>
        typeof item.code === "string" && typeof item.name === "string"
    )
    .map(({ code, name }) => ({ code, name }))
    .sort((first, second) => first.name.localeCompare(second.name))
}

async function getPsgcItems(path: string) {
  const response = await fetch(`${PSGC_API_URL}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 24 * 60 * 60 },
  })

  if (!response.ok) throw new Error(`PSGC API returned ${response.status}.`)
  return unwrapItems(await response.json())
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const level = searchParams.get("level") as AddressLevel | null
  const parent = searchParams.get("parent") ?? ""

  if (
    !level ||
    !["regions", "provinces", "cities", "barangays"].includes(level)
  ) {
    return errorResponse("A valid address level is required.", 400)
  }

  try {
    if (level === "regions") {
      const regions = normalizeOptions(await getPsgcItems("/regions"))
      if (!regions.some(({ code }) => code === NIR_CODE)) {
        regions.push({ code: NIR_CODE, name: "Negros Island Region (NIR)" })
        regions.sort((first, second) => first.name.localeCompare(second.name))
      }
      return Response.json({ options: regions })
    }

    if (level === "provinces") {
      if (!isPsgcCode(parent)) return errorResponse("Invalid region code.", 400)

      let provinces =
        parent === NIR_CODE
          ? [...NIR_PROVINCES]
          : normalizeOptions(await getPsgcItems(`/regions/${parent}/provinces`))

      // The upstream hierarchy predates NIR; avoid showing its provinces in
      // their former regions after adding the current PSA region grouping.
      if (parent === "0600000000") {
        provinces = provinces.filter(({ code }) => code !== "0604500000")
      }
      if (parent === "0700000000") {
        provinces = provinces.filter(
          ({ code }) => code !== "0704600000" && code !== "0706100000"
        )
      }

      // NCR has cities and one municipality but no province layer.
      if (provinces.length === 0) {
        provinces.push({ code: `region:${parent}`, name: "Metro Manila" })
      }

      return Response.json({ options: provinces })
    }

    if (level === "cities") {
      const regionMatch = /^region:(\d{10})$/.exec(parent)
      if (!regionMatch && !isPsgcCode(parent)) {
        return errorResponse("Invalid province code.", 400)
      }

      const path = regionMatch
        ? `/regions/${regionMatch[1]}/cities-municipalities`
        : `/provinces/${parent}/cities-municipalities`

      return Response.json({
        options: normalizeOptions(await getPsgcItems(path)),
      })
    }

    if (!isPsgcCode(parent)) return errorResponse("Invalid city code.", 400)

    return Response.json({
      options: normalizeOptions(
        await getPsgcItems(`/cities-municipalities/${parent}/barangays`)
      ),
    })
  } catch (error) {
    console.error("Unable to load PSGC address options", error)
    return errorResponse("Address options are unavailable right now.", 502)
  }
}
