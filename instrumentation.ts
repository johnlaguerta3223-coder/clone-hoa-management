export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureAccessPermissionsSeeded } = await import(
      "@/lib/access-permissions-data"
    )
    await ensureAccessPermissionsSeeded("startup")
  }
}
