import { NextResponse, type NextRequest } from "next/server"
import { getSessionFromToken, SESSION_COOKIE_NAME } from "@/lib/session-token"

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "") || "/"
  const isGuestPage = ["/", "/login", "/register"].includes(pathname)
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = token ? await getSessionFromToken(token) : null

  let response: NextResponse
  if (session && isGuestPage) {
    response = NextResponse.redirect(new URL("/dashboard", request.url))
  } else if (!session && !isGuestPage) {
    response = NextResponse.redirect(new URL("/login", request.url))
  } else {
    response = NextResponse.next()
  }

  if (token && !session) {
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    })
  }
  // Personalized redirect decisions must never be reused by a shared cache.
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/register",
    "/dashboard/:path*",
    "/access-roles/:path*",
    "/advisory-class/:path*",
    "/class-reports/:path*",
    "/manage-clearance/:path*",
    "/manage-reports/:path*",
    "/manage-staff/:path*",
    "/manage-admin/:path*",
    "/manage-students/:path*",
    "/manage-teachers/:path*",
    "/my-records/:path*",
    "/my-reports/:path*",
    "/profile/:path*",
    "/report-summaries/:path*",
    "/school-levels/:path*",
    "/offense-policy/:path*",
    "/incident-types/:path*",
    "/locations/:path*",
    "/sections/:path*",
    "/terms-and-conditions/:path*",
    "/student-lookup/:path*",
    "/student-records/:path*",
    "/submit-report/:path*",
    "/year-levels/:path*",
  ],
}
