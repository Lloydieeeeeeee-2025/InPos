"use client"
import { useEffect, useRef, useState } from "react"

interface ViewTransactionsProps {
    isOpen: boolean
    onClose: () => void
    accountId: string | null
}

interface TransactionItem {
    name: string
    qty: number
    price: number
    total: number
}

interface Transaction {
    id: string
    date: string
    totalAmount: number
    items: TransactionItem[]
}

export default function ViewTransactions({ isOpen, onClose, accountId }: ViewTransactionsProps) {
    const modalRef = useRef<HTMLDivElement>(null)
    const [isClosing, setIsClosing] = useState(false)
    const [isVisible, setIsVisible] = useState(false)
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({})
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen && accountId) {
            fetchTransactions()
        }
    }, [isOpen, accountId])

    const fetchTransactions = async () => {
        if (!accountId) return

        try {
            setLoading(true)
            setError(null)
            const res = await fetch(`/api/transactions?accountId=${accountId}`)
            if (!res.ok) throw new Error('Failed to fetch transactions')
            const data: Transaction[] = await res.json()
            setTransactions(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (isOpen) {
            setIsVisible(true)
            setIsClosing(false)
            document.body.style.overflow = "hidden"
        } else {
            setIsVisible(false)
            document.body.style.overflow = "unset"
        }
    }, [isOpen])

    const handleClose = () => {
        setIsClosing(true)
        setIsVisible(false)
        setTimeout(() => {
            setIsClosing(false)
            onClose()
            document.body.style.overflow = "unset"
            setExpandedRows({})
        }, 300)
    }

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen && !isClosing) {
                handleClose()
            }
        }
        if (isOpen) {
            document.addEventListener("keydown", handleEscape)
        }
        return () => {
            document.removeEventListener("keydown", handleEscape)
        }
    }, [isOpen, isClosing])

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            handleClose()
        }
    }

    const toggleRow = (id: string) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }))
    }

    if (!isOpen && !isClosing && !isVisible) return null

    return (
        <div className={`fixed inset-0 z-50 flex items-start justify-end transition-opacity duration-300 ease-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={handleBackdropClick} role="dialog" aria-modal="true" aria-labelledby="view-transactions-title">
            <div className="absolute inset-0 bg-black/10" />

            <div ref={modalRef} className={`relative w-full sm:w-[30vw] sm:min-w-[320px] max-w-full h-screen bg-white transform transition-transform duration-200 ease-out z-10 ${isClosing ? "animate-slideOutRight" : "animate-slideInRight"}`}>
                <div className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-white">
                    <h2 id="view-transactions-title" className="text-lg md:text-xl font-bold text-slate-900">Transaction History</h2>
                    <button onClick={handleClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="overflow-y-auto max-h-[calc(100vh-140px)] p-4 md:p-6 space-y-4">
                    {loading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
                        </div>
                    ) : error ? (
                        <div className="p-4 text-center text-red-500 text-sm">{error}</div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">No transactions found.</div>
                    ) : (
                        transactions.map((txn) => (
                            <div key={txn.id} className="bg-white rounded-lg border border-slate-300 overflow-hidden">
                                <div className="p-4 flex flex-col sm:flex-row justify-between gap-3 bg-slate-100">
                                    <div>
                                        <span className="text-lg font-bold text-slate-600">₱{txn.totalAmount.toFixed(2)}</span>
                                        <button onClick={() => toggleRow(txn.id)} className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-600 transition-colors">
                                            {expandedRows[txn.id] ? "View Less" : "View More"}
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform duration-200 ${expandedRows[txn.id] ? "rotate-180" : ""}`}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                            </svg>
                                        </button>
                                    </div>
                                    <div className="w-full sm:w-auto">
                                        <p className="text-xs text-slate-600 uppercase tracking-wide">{txn.date}</p>
                                    </div>
                                </div>

                                <div className={`border-t border-slate-300 transition-all duration-300 ease-in-out overflow-hidden ${expandedRows[txn.id] ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
                                    <div className="p-4 space-y-3">
                                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Items Purchased</h4>
                                        {txn.items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-start text-sm">
                                                <div className="flex-1 pr-4">
                                                    <p className="text-slate-600">{item.name}</p>
                                                    <p className="text-slate-600 text-xs">Qty: {item.qty} x ₱{item.price}</p>
                                                </div>
                                                <p className="text-slate-600 whitespace-nowrap">₱{item.total}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="sticky bottom-0 z-20 flex items-center justify-end gap-3 px-4 md:px-6 py-4 border-t border-slate-200 bg-white">
                    <button onClick={handleClose} className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Close</button>
                </div>
            </div>
        </div>
    )
}