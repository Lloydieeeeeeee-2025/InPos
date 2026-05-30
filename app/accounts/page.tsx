"use client"
import { useState, useEffect, useMemo, ChangeEvent, MouseEvent } from "react"
import AddAccount from "@/components/accounts/addaccount"
import EditAccount from "@/components/accounts/editaccount"
import ViewTransactions from "@/components/accounts/viewtransactions"
import DeleteAccount from "@/components/accounts/deleteaccount"

interface Account {
    id: string
    email: string
    name: string
    profile_picture: string | null
    last_seen: string | null
    control: 1 | 2 | 3
}

export default function Accounts() {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isViewTransactionModalOpen, setIsViewTransactionModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [accounts, setAccounts] = useState<Account[]>([])
    const [searchQuery, setSearchQuery] = useState<string>("")
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const ITEMS_PER_PAGE = 10

    const fetchAccounts = async () => {
        try {
            setLoading(true)
            const res = await fetch("/api/accounts/")
            if (!res.ok) throw new Error("Failed to fetch accounts")
            const data: Account[] = await res.json()
            setAccounts(data)
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An error occurred")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()
    }, [])

    const filteredAccounts = useMemo(() => {
        if (!searchQuery.trim()) return accounts
        const query = searchQuery.toLowerCase()
        return accounts.filter(acc =>
            acc.name.toLowerCase().includes(query) ||
            acc.email.toLowerCase().includes(query)
        )
    }, [accounts, searchQuery])

    const totalPages = Math.ceil(filteredAccounts.length / ITEMS_PER_PAGE)
    const paginatedAccounts = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE
        return filteredAccounts.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredAccounts, currentPage])

    const getRoleLabel = (control: Account["control"]): string => {
        const roles: Record<Account["control"], string> = { 1: "Super Admin", 2: "Admin", 3: "Cashier" }
        return roles[control] || "Unknown"
    }

    const formatActivity = (lastSeen: string | null): string => {
        if (!lastSeen) return "Never"
        const date = new Date(lastSeen)
        if (isNaN(date.getTime())) return "Invalid date"

        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffSec = Math.floor(diffMs / 1000)

        if (diffSec < 60) return "Active just now"

        const diffMin = Math.floor(diffSec / 60)
        if (diffMin < 60) return `${diffMin} min ago`

        const diffHr = Math.floor(diffMin / 60)
        if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? "s" : ""} ago`

        const diffDay = Math.floor(diffHr / 24)
        if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? "s" : ""} ago`

        const diffWeek = Math.floor(diffDay / 7)
        if (diffWeek < 4) return `${diffWeek} week${diffWeek > 1 ? "s" : ""} ago`

        const diffMonth = Math.floor(diffDay / 30)
        if (diffMonth < 12) return `${diffMonth} month${diffMonth > 1 ? "s" : ""} ago`

        const diffYear = Math.floor(diffDay / 365)
        return `${diffYear} year${diffYear > 1 ? "s" : ""} ago`
    }

    const formatExactDate = (lastSeen: string | null): string => {
        if (!lastSeen) return "Never"
        const date = new Date(lastSeen)
        if (isNaN(date.getTime())) return "Invalid date"

        const mm = String(date.getMonth() + 1).padStart(2, "0")
        const dd = String(date.getDate()).padStart(2, "0")
        const yy = String(date.getFullYear()).slice(-2)
        let hours = date.getHours()
        const minutes = String(date.getMinutes()).padStart(2, "0")
        const ampm = hours >= 12 ? "PM" : "AM"
        hours = hours % 12 || 12

        return `${mm}/${dd}/${yy} ${hours}:${minutes} ${ampm}`
    }

    const handlePrev = () => setCurrentPage(p => Math.max(1, p - 1))
    const handleNext = () => setCurrentPage(p => Math.min(totalPages, p + 1))

    const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value)
        setCurrentPage(1)
    }

    const handleAddClick = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault()
        setIsAddModalOpen(true)
    }

    const handleEditClick = (e: MouseEvent<HTMLButtonElement>, account: Account) => {
        e.preventDefault()
        setSelectedAccount(account)
        setIsEditModalOpen(true)
    }

    const handleViewTransactionsClick = (e: MouseEvent<HTMLButtonElement>, accountId: string) => {
        e.preventDefault()
        setSelectedAccountId(accountId)
        setIsViewTransactionModalOpen(true)
    }

    const handleDeleteClick = (e: MouseEvent<HTMLButtonElement>, accountId: string) => {
        e.preventDefault()
        setSelectedAccountId(accountId)
        setIsDeleteModalOpen(true)
    }

    const handleDeleteConfirm = async () => {
        if (!selectedAccountId) return

        try {
            const res = await fetch("/api/accounts/", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: selectedAccountId }),
            })

            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || "Failed to delete account")
            }

            setAccounts(prev => prev.filter(acc => acc.id !== selectedAccountId))
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An error occurred while deleting")
        } finally {
            setIsDeleteModalOpen(false)
            setSelectedAccountId(null)
        }
    }

    const handleDeleteClose = () => {
        setIsDeleteModalOpen(false)
        setSelectedAccountId(null)
    }

    return (
        <>
            <section className="relative flex flex-col rounded-xl bg-white border border-slate-300 bg-clip-border text-slate-600 flex-1 min-h-0 overflow-hidden">
                <div className="p-4 md:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300 flex-shrink-0">
                    <div>
                        <h6 className="text-lg md:text-xl font-bold text-slate-900">User Accounts</h6>
                        <p className="text-sm text-slate-500 mt-1">Manage user accounts and permissions.</p>
                    </div>
                    <span className="text-xs md:text-sm font-medium px-3 py-1 bg-slate-100 rounded-full text-slate-600">Total: {filteredAccounts.length} Users</span>
                </div>

                <div className="p-4 md:p-6 bg-white border-b border-slate-100 flex-shrink-0">
                    <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto z-20">
                            <div className="relative w-full sm:w-64">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                    <svg className="w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                                    </svg>
                                </span>
                                <input type="text" placeholder="Search users..." value={searchQuery} onChange={handleSearchChange} className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 placeholder-slate-400 focus:outline-none" />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
                            <button onClick={handleAddClick} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors focus:outline-none whitespace-nowrap h-10">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Add User
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto lg:overflow-y-auto sm:overflow-y-visible">
                    {loading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
                        </div>
                    ) : error ? (
                        <div className="p-4 text-center text-red-500 text-sm">{error}</div>
                    ) : filteredAccounts.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                            {searchQuery ? "No users match your search." : "No accounts found."}
                        </div>
                    ) : (
                        <table className="min-w-full leading-normal">
                            <thead>
                                <tr>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10"></th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Name</th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Email</th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10 hidden sm:table-cell">Activity</th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10 hidden sm:table-cell">Role</th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Action</th>
                                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedAccounts.map((item: Account) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <button onClick={(e) => handleDeleteClick(e, item.id)} className="text-slate-400 hover:text-red-500 transition-colors focus:outline-none" title="Delete account">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z" />
                                                </svg>
                                            </button>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <div className="flex items-center">
                                                <div className="flex-shrink-0 w-10 h-10">
                                                    <img className="w-full h-full rounded-full object-cover border border-slate-300" src={item.profile_picture || "https://via.placeholder.com/40"} alt={item.name} />
                                                </div>
                                                <div className="ml-3">
                                                    <p className="text-slate-900 whitespace-nowrap font-medium">{item.name}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap">{item.email}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm hidden sm:table-cell">
                                            <p className="text-slate-900 whitespace-nowrap" title={formatExactDate(item.last_seen)}>{formatActivity(item.last_seen)}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm hidden sm:table-cell">
                                            <p className="text-slate-900 whitespace-nowrap capitalize">{getRoleLabel(item.control)}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <div className="flex gap-2">
                                                <button onClick={(e) => handleEditClick(e, item)} className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none">Edit</button>
                                            </div>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <div className="flex gap-2">
                                                <button onClick={(e) => handleViewTransactionsClick(e, item.id)} className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none">View Transactions</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="px-5 py-4 bg-white border-t border-slate-300 flex flex-col xs:flex-row items-center justify-between gap-4 flex-shrink-0">
                    <span className="text-xs xs:text-sm text-slate-500">
                        Showing <span className="font-medium text-slate-900">{paginatedAccounts.length > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}</span> to <span className="font-medium text-slate-900">{Math.min(currentPage * ITEMS_PER_PAGE, filteredAccounts.length)}</span> of <span className="font-medium text-slate-900">{filteredAccounts.length}</span> Entries
                    </span>
                    <div className="inline-flex rounded-md">
                        <button onClick={handlePrev} disabled={currentPage === 1} className="px-4 py-2 border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-l-md transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>
                        <button onClick={handleNext} disabled={currentPage === totalPages || totalPages === 0} className="px-4 py-2 border-t border-b border-r border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-r-md transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
                    </div>
                </div>
            </section>

            <AddAccount isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSuccess={() => { fetchAccounts(); }} />
            <EditAccount isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} account={selectedAccount} onSuccess={() => { fetchAccounts() }} />
            <ViewTransactions isOpen={isViewTransactionModalOpen} onClose={() => setIsViewTransactionModalOpen(false)} accountId={selectedAccountId} />
            <DeleteAccount isOpen={isDeleteModalOpen} onClose={handleDeleteClose} onConfirm={handleDeleteConfirm} />
        </>
    )
}