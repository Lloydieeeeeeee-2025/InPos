import { NextRequest, NextResponse } from "next/server"
import { inposdb } from "@/lib/inposdb"

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const code = searchParams.get("code")

  if (!code) {
    const isJsonRequest = req.headers.get("accept")?.includes("application/json")

    if (isJsonRequest) {
      const adminId = req.cookies.get("adminId")?.value
      return NextResponse.json({ id: adminId ?? null }, { status: 200 })
    }

    const params = new URLSearchParams({
      client_id: process.env.AUTH_GOOGLE_ID!,
      redirect_uri: "http://localhost:3000/api/googleauth",
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
    })
    return NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params}`
    )
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.AUTH_GOOGLE_ID!,
        client_secret: process.env.AUTH_GOOGLE_SECRET!,
        redirect_uri: "http://localhost:3000/api/googleauth",
        grant_type: "authorization_code",
      }),
    })

    const tokens = await tokenRes.json()

    if (!tokenRes.ok || !tokens.access_token) {
      console.error("Token exchange failed:", { status: tokenRes.status, body: tokens })
      return NextResponse.redirect(new URL("/?error=token_exchange_failed", req.url))
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })

    const user = await userRes.json()

    if (!user.email) {
      return NextResponse.redirect(new URL("/?error=no_email", req.url))
    }

    const [rows]: any = await inposdb.execute(
      "SELECT id FROM accounts WHERE email = ?",
      [user.email]
    )

    if (!rows || rows.length === 0) {
      return NextResponse.redirect(new URL("/?error=account_not_found", req.url))
    }

    const response = NextResponse.redirect(new URL("/dashboard", req.url))
    response.cookies.set("adminId", rows[0].id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error("Google auth error:", error)
    return NextResponse.redirect(new URL("/?error=server_error", req.url))
  }
}