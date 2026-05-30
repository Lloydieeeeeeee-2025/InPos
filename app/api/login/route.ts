import { NextRequest, NextResponse } from "next/server"
import { inposdb } from "@/lib/inposdb"
import bcrypt from "bcrypt"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ field: "general", message: "Email and password are required." }, { status: 400 })
    }

    const [rows]: any = await inposdb.execute("SELECT id, email, password FROM accounts WHERE email = ?", [email])

    if (!rows || rows.length === 0) {
      return NextResponse.json({ field: "email", message: "No account found with this email address." }, { status: 401 })
    }

    const account = rows[0]
    const passwordMatch = await bcrypt.compare(password, account.password)

    if (!passwordMatch) {
      return NextResponse.json({ field: "password", message: "Incorrect password. Please try again." }, { status: 401 })
    }

    const response = NextResponse.json({ success: true, id: account.id }, { status: 200 })

    response.cookies.set("adminId", account.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ field: "general", message: "An unexpected error occurred. Please try again." }, { status: 500 })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { status: 200 })

  response.cookies.set("adminId", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })

  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate")
  response.headers.set("Pragma", "no-cache")
  response.headers.set("Expires", "0")

  return response
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await inposdb.execute("UPDATE accounts SET last_seen = NOW() WHERE id = ?", [id])

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error("Ping error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}