import { NextResponse, type NextRequest } from "next/server"
import { getSessionFromToken, SESSION_COOKIE_NAME } from "@/lib/session-token"

const COLLECTOR_ROLE = 4
const TERMINAL_PATH = "/terminal"

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "") || "/"
  const isGuestPage = ["/", "/login", "/register"].includes(pathname)
  const isTerminal =
    pathname === TERMINAL_PATH || pathname.startsWith(`${TERMINAL_PATH}/`)
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = token ? await getSessionFromToken(token) : null
  const isCollector = session?.role === COLLECTOR_ROLE
  const home = isCollector ? TERMINAL_PATH : "/dashboard"

  let response: NextResponse
  if (session && isGuestPage) {
    response = NextResponse.redirect(new URL(home, request.url))
  } else if (!session && !isGuestPage) {
    response = NextResponse.redirect(new URL("/login", request.url))
  } else if (session && isCollector && !isTerminal) {
    // Collector accounts only use the transaction terminal.
    response = NextResponse.redirect(new URL(TERMINAL_PATH, request.url))
  } else if (session && !isCollector && isTerminal) {
    response = NextResponse.redirect(new URL("/dashboard", request.url))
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
    "/terminal/:path*",
    "/dashboard/:path*",
    "/accounts/:path*",
    "/residence/:path*",
    "/payment-record/:path*",
    "/collector-payments/:path*",
    "/reports/:path*",
    "/expenses/:path*",
    "/announcements/:path*",
    "/archive-residence/:path*",
    "/terms-and-conditions/:path*",
    "/system-settings/:path*",
    "/access-roles/:path*",
    "/profile/:path*",
  ],
}
