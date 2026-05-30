"use client"
import { useEffect, useRef, useState } from "react"

interface DailyRevenueProps {
    isOpen: boolean
    onClose: () => void
    selectedItem: any | null
}

interface TransactionDetail {
    id: string
    time: string
    qty: number
    total: number
}

interface RevenueEntry {
    id: string
    date: string
    totalAmount: number
    items: TransactionDetail[]
}

export default function DailyRevenue({ isOpen, onClose, selectedItem }: DailyRevenueProps) {
    const modalRef = useRef<HTMLDivElement>(null)
    const [isClosing, setIsClosing] = useState(false)
    const [isVisible, setIsVisible] = useState(false)
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({})
    const [revenues, setRevenues] = useState<RevenueEntry[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (isOpen && selectedItem?.id) {
            const fetchRevenue = async () => {
                setLoading(true)
                try {
                    const res = await fetch(`/api/inventory?type=daily-revenue&variantId=${selectedItem.id}`)
                    if (res.ok) {
                        const data = await res.json()
                        setRevenues(data)
                    }
                } catch (err) {
                    console.error("Failed to fetch revenue", err)
                } finally {
                    setLoading(false)
                }
            }
            fetchRevenue()
        } else {
            setRevenues([])
        }
    }, [isOpen, selectedItem])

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
            if (e.key === "Escape" && isOpen && !isClosing) handleClose()
        }
        if (isOpen) document.addEventListener("keydown", handleEscape)
        return () => document.removeEventListener("keydown", handleEscape)
    }, [isOpen, isClosing])

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) handleClose()
    }

    const toggleRow = (id: string) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }))
    }

    if (!isOpen && !isClosing && !isVisible) return null

    return (
        <div className={`fixed inset-0 z-50 flex items-start justify-end transition-opacity duration-300 ease-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={handleBackdropClick} role="dialog" aria-modal="true" aria-labelledby="daily-revenue-title">
            <div className="absolute inset-0 bg-black/10" />
            <div ref={modalRef} className={`relative w-full sm:w-[30vw] sm:min-w-[320px] max-w-full h-screen bg-white transform transition-transform duration-200 ease-out z-10 ${isClosing ? "animate-slideOutRight" : "animate-slideInRight"}`}>
                <div className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-white">
                    <div>
                        <h2 id="daily-revenue-title" className="text-lg md:text-xl font-bold text-slate-900">Daily Revenue</h2>
                        {selectedItem && <p className="text-xs text-slate-500 mt-1 truncate max-w-[200px]">{selectedItem.name}</p>}
                    </div>
                    <button onClick={handleClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="overflow-y-auto max-h-[calc(100vh-140px)] p-4 md:p-6 space-y-4">
                    {loading ? (
                        <div className="text-center py-10 text-slate-500">Loading revenue data...</div>
                    ) : revenues.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">No revenue data found for this item.</div>
                    ) : (
                        revenues.map((rev) => (
                            <div key={rev.id} className="bg-white rounded-lg border border-slate-300 overflow-hidden">
                                <div className="p-4 flex flex-col sm:flex-row justify-between gap-3 bg-slate-100">
                                    <div>
                                        <span className="text-lg font-bold text-slate-600">₱{rev.totalAmount.toFixed(2)}</span>
                                        <button onClick={() => toggleRow(rev.id)} className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-600 transition-colors ml-2">
                                            {expandedRows[rev.id] ? "View Less" : "View More"}
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform duration-200 ${expandedRows[rev.id] ? "rotate-180" : ""}`}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                            </svg>
                                        </button>
                                    </div>
                                    <div className="w-full sm:w-auto">
                                        <p className="text-xs text-slate-600 uppercase tracking-wide">{rev.date}</p>
                                    </div>
                                </div>
                                <div className={`border-t border-slate-300 transition-all duration-300 ease-in-out overflow-hidden ${expandedRows[rev.id] ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
                                    <div className="p-4 space-y-3">
                                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Transaction Details</h4>
                                        {rev.items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-start text-sm">
                                                <div className="flex-1 pr-4">
                                                    <p className="text-slate-600 whitespace-nowrap">₱{item.total.toFixed(2)}</p>
                                                    <p className="text-slate-600">Qty: {item.qty}</p>
                                                </div>
                                                <p className="text-slate-600">{item.time}</p>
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