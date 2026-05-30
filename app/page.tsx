"use client"
import Image from "next/image"
import Link from "next/link"
import { useState, FormEvent, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import LoginModal from "@/components/accounts/loginmodal"

function HomeContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({})
  const [loading, setLoading] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get("error") === "account_not_found") {
      setIsLoginModalOpen(true)
    }
  }, [searchParams])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrors({})
    const form = e.currentTarget
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim()
    const password = (form.elements.namedItem("password") as HTMLInputElement).value

    const newErrors: typeof errors = {}
    if (!email) newErrors.email = "Email address is required."
    if (!password) newErrors.password = "Password is required."

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setLoading(true)

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setErrors({ [data.field]: data.message })
        return
      }

      if (data.id) {
        localStorage.setItem("adminId", data.id)
      }

      router.push("/dashboard")
    } catch {
      setErrors({ general: "An unexpected error occurred. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  const googleOAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID ?? "",
    redirect_uri: "http://localhost:3000/api/googleauth",
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
  })}`

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Sign in to access InPOS</h2>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 sm:rounded-lg sm:px-10 border border-slate-300">
          <form className="space-y-6" onSubmit={handleSubmit} noValidate>
            {errors.general && (
              <p className="text-sm text-red-500 text-center">{errors.general}</p>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-600">Email address</label>
              <div className="mt-1 relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm0 0c0 1.657 1.007 3 2.25 3S21 13.657 21 12a9 9 0 1 0-2.636 6.364M16.5 12V8.25" />
                  </svg>
                </span>
                <input id="email" name="email" type="email" autoComplete="email" className={`appearance-none rounded-lg relative block w-full px-3 py-2 pl-10 border placeholder-slate-400 text-slate-600 focus:outline-none focus:ring-0 focus:z-10 sm:text-sm ${errors.email ? "border-red-400 focus:border-red-400" : "border-slate-300 focus:border-slate-300"}`} placeholder="Enter your email address" />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-600">Password</label>
              <div className="mt-1 relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                  </svg>
                </span>
                <input id="password" name="password" type="password" autoComplete="current-password" className={`appearance-none rounded-lg relative block w-full px-3 py-2 pl-10 border placeholder-slate-400 text-slate-600 focus:outline-none focus:ring-0 focus:z-10 sm:text-sm ${errors.password ? "border-red-400 focus:border-red-400" : "border-slate-300 focus:border-slate-300"}`} placeholder="Enter your password" />
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                {/*
                <input id="remember_me" name="remember_me" type="checkbox" className="h-4 w-4 text-slate-600 focus:ring-slate-500 border-slate-300 rounded" />
                <label htmlFor="remember_me" className="ml-2 block text-sm text-slate-600">Remember me</label>
                */}
              </div>
              <div className="text-sm">
                <Link href="#" className="font-medium text-slate-600 hover:text-slate-800">Forgot your password?</Link>
              </div>
            </div>

            <div>
              <button type="submit" disabled={loading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-slate-900 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed">
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-slate-500">Or continue with</span>
              </div>
            </div>

            <div className="mt-5">
              <a href={googleOAuthUrl} className="w-full flex items-center justify-center gap-2 px-8 py-3 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 bg-white hover:bg-slate-50">
                <Image className="h-6 w-6" src="https://www.svgrepo.com/show/506498/google.svg" alt="Google" width={24} height={24} />
                Continue with Google
              </a>
            </div>
          </div>
        </div>
      </div>

      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
    </div>
  )
}

export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  )
}