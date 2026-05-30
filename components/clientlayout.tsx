"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import Navigation from "@/components/navigation"

const PROTECTED_PATHS = ["/dashboard", "/accounts", "/pos", "/inventory"]

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const router = useRouter()
    const isLoginPage = pathname === "/"
    const isProtected = PROTECTED_PATHS.some(path => pathname.startsWith(path))

    const checkSession = async () => {
        try {
            const res = await fetch("/api/googleauth", {
                headers: { Accept: "application/json" },
                cache: "no-store",
            })
            const data = await res.json()

            if (!data.id) {
                localStorage.removeItem("adminId")
                router.replace("/")
                return
            }

            if (!localStorage.getItem("adminId")) {
                localStorage.setItem("adminId", data.id)
            }
        } catch {
            router.replace("/")
        }
    }

    useEffect(() => {
        if (!isProtected) return

        checkSession()

        const handlePageShow = (e: PageTransitionEvent) => {
            if (e.persisted) checkSession()
        }

        window.addEventListener("pageshow", handlePageShow)
        return () => window.removeEventListener("pageshow", handlePageShow)
    }, [pathname])

    return (
        <>
            {!isLoginPage && <Navigation />}
            {isLoginPage ? (
                <main className="flex-1 flex flex-col w-full">{children}</main>
            ) : (
                <main className="flex-1 flex flex-col lg:ml-[264px] transition-all duration-300 w-full min-w-0 overflow-hidden">
                    <div className="h-[57px] w-full lg:hidden flex-shrink-0" aria-hidden="true" />
                    <div className="p-4 md:p-8 flex-1 flex flex-col w-full max-w-[100vw] min-h-0">{children}</div>
                </main>
            )}
        </>
    )
}