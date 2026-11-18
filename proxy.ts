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
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/register",
    "/dashboard/:path*",
    "/accounts/:path*",
    "/residence/:path*",
    "/payment-record/:path*",
    "/collector-payments/:path*",
    "/announcements/:path*",
    "/archive-residence/:path*",
    "/terms-and-conditions/:path*",
    "/access-roles/:path*",
    "/profile/:path*",
  ],
}
