import { NextRequest, NextResponse } from "next/server"

const PROTECTED_PATHS = ["/dashboard", "/accounts", "/pos", "/inventory"]

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl

    const isProtected = PROTECTED_PATHS.some(path => pathname.startsWith(path))
    if (!isProtected) return NextResponse.next()

    const adminId = req.cookies.get("adminId")?.value

    if (!adminId) {
        const loginUrl = new URL("/", req.url)
        return NextResponse.redirect(loginUrl)
    }

    const response = NextResponse.next()
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate")
    response.headers.set("Pragma", "no-cache")
    response.headers.set("Expires", "0")

    return response
}

export const config = {
    matcher: ["/dashboard/:path*", "/accounts/:path*", "/pos/:path*", "/inventory/:path*"],
}