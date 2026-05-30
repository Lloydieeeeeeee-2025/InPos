"use client"
import { useEffect, useState } from "react"

interface ConfirmationModalProps {
    isOpen: boolean
    transactionId?: string
    onConfirm: () => void
    onClose: () => void
}

export default function ConfirmationModal({ isOpen, transactionId, onConfirm, onClose }: ConfirmationModalProps) {
    const [mounted, setMounted] = useState(false)
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        if (isOpen) {
            setMounted(true)
            requestAnimationFrame(() => {
                requestAnimationFrame(() => setVisible(true))
            })
        } else {
            setVisible(false)
            const timer = setTimeout(() => setMounted(false), 200)
            return () => clearTimeout(timer)
        }
    }, [isOpen])

    if (!mounted) return null

    return (
        <div
            className={`overflow-y-auto overflow-x-hidden fixed top-0 right-0 left-0 z-50 flex justify-center items-center w-full inset-0 h-full bg-black/10 transition-opacity duration-200 ease-in-out ${visible ? "opacity-100" : "opacity-0"}`}
        >
            <div
                className={`relative p-4 w-full max-w-md h-full md:h-auto transition-all duration-200 ease-in-out ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="relative p-4 text-center bg-white rounded-lg shadow-sm border border-slate-300 sm:p-5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-600 absolute top-2.5 right-2.5 bg-transparent hover:bg-slate-100 hover:text-slate-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
                    >
                        <svg aria-hidden="true" className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        <span className="sr-only">Close modal</span>
                    </button>
                    <p className="mb-4 text-gray-600 dark:text-slate-300">
                        Your sale has been recorded successfully.
                    </p>
                    <div className="flex justify-center">
                        <button
                            type="button"
                            onClick={onConfirm}
                            className="py-2 px-3 text-sm font-medium text-center text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus:outline-none"
                        >
                            Confirm
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}