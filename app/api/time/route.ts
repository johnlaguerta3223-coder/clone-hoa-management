export const dynamic = "force-dynamic"

export function GET() {
  return Response.json(
    { timestamp: Date.now() },
    { headers: { "Cache-Control": "no-store" } },
  )
}
