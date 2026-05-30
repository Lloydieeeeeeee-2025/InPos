"use client"
import Link from "next/link"
import Image from "next/image"
import { useState, useEffect, useRef, useCallback } from "react"
import { usePathname, useRouter } from "next/navigation"
import EditAccount from "./accounts/editaccount"

interface Account {
    id: string
    email: string
    name: string
    profile_picture: string | null
    last_seen: string | null
    control: 1 | 2 | 3
}

const ROLE_LABELS: Record<1 | 2 | 3, string> = {
    1: "Super Administrator",
    2: "Administrator",
    3: "Cashier",
}

const PING_INTERVAL_MS = 30_000
const DEBOUNCE_MS = 5_000

export default function Navigation() {
    const [menuOpen, setMenuOpen] = useState(false)
    const [isEditAccountOpen, setIsEditAccountOpen] = useState(false)
    const [account, setAccount] = useState<Account | null>(null)
    const pathname = usePathname()
    const router = useRouter()
    const lastPingRef = useRef<number>(0)

    const isActive = (path: string) => pathname === path
    const activeClasses = "text-slate-900 bg-slate-100 border-r-4 border-slate-800"
    const inactiveClasses = "hover:text-slate-900 hover:bg-slate-100 hover:border-r-4 border-transparent text-slate-600"

    const ping = useCallback(async () => {
        const now = Date.now()
        if (now - lastPingRef.current < DEBOUNCE_MS) return
        lastPingRef.current = now

        const id = localStorage.getItem("adminId")
        if (!id) return

        try {
            await fetch("/api/login", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            })
        } catch {
        }
    }, [])

    useEffect(() => {
        const events = ["click", "keydown", "mousemove", "touchstart", "scroll"]
        events.forEach(ev => window.addEventListener(ev, ping, { passive: true }))
        const interval = setInterval(ping, PING_INTERVAL_MS)
        ping()
        return () => {
            events.forEach(ev => window.removeEventListener(ev, ping))
            clearInterval(interval)
        }
    }, [ping])

    const fetchAccount = async () => {
        let adminId = localStorage.getItem("adminId")

        if (!adminId) {
            try {
                const meRes = await fetch("/api/googleauth", {
                    headers: { Accept: "application/json" },
                })
                const meData = await meRes.json()
                if (meData.id) {
                    localStorage.setItem("adminId", meData.id)
                    adminId = meData.id
                }
            } catch {
            }
        }

        if (!adminId) return

        try {
            const res = await fetch("/api/accounts")
            if (!res.ok) return
            const accounts: Account[] = await res.json()
            const found = accounts.find((a) => a.id === adminId) || null
            setAccount(found)
        } catch {
        }
    }

    useEffect(() => {
        fetchAccount()
    }, [])

    const handleSignOut = async () => {
        await fetch("/api/login", { method: "DELETE" })
        localStorage.removeItem("adminId")
        document.cookie = "adminId=; path=/; max-age=0; SameSite=Lax"
        router.replace("/")
    }

    const control = account?.control
    const showDashboard = true
    const showPOS = true
    const showInventory = control === 1 || control === 2
    const showAccounts = control === 1

    return (
        <>
            <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-300 flex items-center justify-between px-4 py-3 h-[57px]">
                <Image src="/logo.png" width={120} height={40} className="h-10 w-auto object-contain" alt="InPOS logo" />
                <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 rounded-md text-slate-700 hover:bg-slate-100 focus:outline-none" aria-label={menuOpen ? "Close menu" : "Open menu"}>
                    {menuOpen ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 5.25h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5" />
                        </svg>
                    )}
                </button>
            </div>

            {menuOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setMenuOpen(false)} />
            )}

            <aside className={`bg-white border-r border-slate-300 flex flex-col fixed top-0 left-0 h-full max-w-[264px] w-full py-6 overflow-auto z-40 transition-transform duration-300 ${menuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
                <div className="px-4">
                    <Image src="/logo.png" width={200} height={80} className="w-full h-auto object-contain" alt="InPOS logo" />
                </div>

                <hr className="my-6 border-slate-300" />

                <button onClick={() => setIsEditAccountOpen(true)} className="flex items-center gap-4 mb-6 px-6 py-3 w-full text-left hover:bg-slate-50 transition-colors">
                    {account?.profile_picture ? (
                        <img src={account.profile_picture} width={40} height={40} className="w-10 h-10 rounded-md border border-slate-300 object-cover" alt={account.name} />
                    ) : (
                        <div className="w-10 h-10 rounded-md border border-slate-300 bg-slate-100 flex items-center justify-center text-slate-500 text-sm font-semibold flex-shrink-0">
                            {account?.name?.charAt(0)?.toUpperCase() ?? "?"}
                        </div>
                    )}
                    <div className="min-w-0">
                        <p className="text-sm text-slate-800 font-medium truncate">{account?.name ?? "Loading..."}</p>
                        <p className="text-xs text-slate-500 truncate">{account?.control ? ROLE_LABELS[account.control] : " "}</p>
                    </div>
                </button>

                <nav className="flex-1">
                    <ul className="space-y-0.5 text-sm font-medium">
                        {showDashboard && (
                            <li>
                                <Link href="/dashboard" onClick={() => setMenuOpen(false)} className={`flex items-center gap-2.5 px-6 py-3 transition-all ${isActive("/dashboard") ? activeClasses : inactiveClasses}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                                    </svg>
                                    Dashboard
                                </Link>
                            </li>
                        )}
                        {showPOS && (
                            <li>
                                <Link href="/pos" onClick={() => setMenuOpen(false)} className={`flex items-center gap-2.5 px-6 py-3 transition-all ${isActive("/pos") ? activeClasses : inactiveClasses}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M12 19.5M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
                                    </svg>
                                    POS
                                </Link>
                            </li>
                        )}
                        {showInventory && (
                            <li>
                                <Link href="/inventory" onClick={() => setMenuOpen(false)} className={`flex items-center gap-2.5 px-6 py-3 transition-all ${isActive("/inventory") ? activeClasses : inactiveClasses}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m7.875 14.25 1.214 1.942a2.25 2.25 0 0 0 1.908 1.058h2.006c.776 0 1.497-.4 1.908-1.058l1.214-1.942M2.41 9h4.636a2.25 2.25 0 0 1 1.872 1.002l.164.246a2.25 2.25 0 0 0 1.872 1.002h2.092a2.25 2.25 0 0 0 1.872-1.002l.164-.246A2.25 2.25 0 0 1 16.954 9h4.636M2.41 9a2.25 2.25 0 0 0-.16.832V12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 12V9.832c0-.287-.055-.57-.16-.832M2.41 9a2.25 2.25 0 0 1 .382-.632l3.285-3.832a2.25 2.25 0 0 1 1.708-.786h8.43c.657 0 1.281.287 1.709.786l3.284 3.832c.163.19.291.404.382.632M4.5 20.25h15A2.25 2.25 0 0 0 21.75 18v-2.625c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125V18a2.25 2.25 0 0 0 2.25 2.25Z" />
                                    </svg>
                                    Inventory
                                </Link>
                            </li>
                        )}
                        {showAccounts && (
                            <li>
                                <Link href="/accounts" onClick={() => setMenuOpen(false)} className={`flex items-center gap-2.5 px-6 py-3 transition-all ${isActive("/accounts") ? activeClasses : inactiveClasses}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
                                    </svg>
                                    Accounts
                                </Link>
                            </li>
                        )}
                    </ul>
                </nav>

                <div className="border-t border-slate-300">
                    <button onClick={handleSignOut} className="flex items-center gap-2.5 mt-5 px-6 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100 transition-all w-full text-left">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                        </svg>
                        Sign Out
                    </button>
                </div>
            </aside>

            <EditAccount isOpen={isEditAccountOpen} onClose={() => setIsEditAccountOpen(false)} account={account} onSuccess={fetchAccount} />
        </>
    )
}