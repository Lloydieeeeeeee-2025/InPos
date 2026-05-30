"use client"
import { useEffect, useRef, useState, FormEvent } from "react"

interface Account {
    id: string
    email: string
    name: string
    profile_picture: string | null
    last_seen: string | null
    control: 1 | 2 | 3
}

interface EditAccountProps {
    isOpen: boolean
    onClose: () => void
    account?: Account | null
    onSuccess?: () => void
}

// Role options: id is the numeric value stored in DB, label is display text
const ROLE_OPTIONS: { id: 1 | 2 | 3; label: string }[] = [
    { id: 1, label: "Super Admin" },
    { id: 2, label: "Admin" },
    { id: 3, label: "Cashier" },
]

const getRoleLabel = (control: 1 | 2 | 3): string => {
    return ROLE_OPTIONS.find(r => r.id === control)?.label || "Unknown"
}

export default function EditAccount({ isOpen, onClose, account, onSuccess }: EditAccountProps) {
    const modalRef = useRef<HTMLDivElement>(null)
    const [isClosing, setIsClosing] = useState(false)
    const [isVisible, setIsVisible] = useState(false)
    const [roleOpen, setRoleOpen] = useState(false)

    // Form State
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [control, setControl] = useState<1 | 2 | 3>(1)
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [profileImageFile, setProfileImageFile] = useState<File | null>(null)
    const [previewImage, setPreviewImage] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen && account) {
            setName(account.name || "")
            setEmail(account.email || "")
            setControl(account.control || 1)
            setPreviewImage(account.profile_picture)
            setCurrentPassword("")
            setNewPassword("")
            setProfileImageFile(null)
            setError(null)
            setRoleOpen(false)
        }
    }, [isOpen, account])

    // Modal visibility & body scroll lock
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

    const handleRoleSelect = (roleId: 1 | 2 | 3) => {
        setControl(roleId)
        setRoleOpen(false)
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null
        setProfileImageFile(file)
        if (file) {
            const reader = new FileReader()
            reader.onloadend = () => setPreviewImage(reader.result as string)
            reader.readAsDataURL(file)
        } else {
            setPreviewImage(account?.profile_picture || null)
        }
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (!account?.id) return

        setIsSubmitting(true)
        setError(null)

        try {
            let profilePicBase64: string | undefined = undefined
            if (profileImageFile) {
                const reader = new FileReader()
                const base64Promise = new Promise<string>((resolve) => {
                    reader.onloadend = () => resolve(reader.result as string)
                })
                reader.readAsDataURL(profileImageFile)
                profilePicBase64 = await base64Promise
            }

            const payload: any = {
                id: account.id,
                name,
                email,
                control,
            }

            if (currentPassword && newPassword) {
                payload.password = currentPassword
                payload.newPassword = newPassword
            } else if (currentPassword || newPassword) {
                throw new Error("Please provide both current and new password to change it.")
            }

            if (profilePicBase64) {
                payload.profile_picture = profilePicBase64
            }

            const res = await fetch("/api/accounts", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || "Failed to update account")

            onSuccess?.()
            handleClose()
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An unexpected error occurred")
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!isOpen && !isClosing && !isVisible) return null

    return (
        <div className={`fixed inset-0 z-50 flex items-start justify-end transition-opacity duration-300 ease-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={handleBackdropClick} role="dialog" aria-modal="true" aria-labelledby="edit-account-title">
            <div className="absolute inset-0 bg-black/10" />
            <div ref={modalRef} className={`relative w-full sm:w-[30vw] sm:min-w-[320px] max-w-full h-screen bg-white shadow-sm transform transition-transform duration-200 ease-out z-10 ${isClosing ? "animate-slideOutRight" : "animate-slideInRight"}`}>

                <div className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-white">
                    <h2 id="edit-account-title" className="text-lg md:text-xl font-bold text-slate-900">Edit Account</h2>
                    <button type="button" onClick={handleClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="overflow-y-auto max-h-[calc(100vh-140px)] p-4 md:p-6 space-y-5">
                        {error && <div className="text-sm text-red-500 bg-red-50 p-2 rounded border border-red-200">{error}</div>}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                Role <span className="text-red-500">*</span>
                            </label>
                            <div className="relative w-full">
                                <button type="button" onClick={() => setRoleOpen(!roleOpen)} className="flex items-center justify-between w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-600 hover:text-slate-900">
                                    <span>{getRoleLabel(control)}</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${roleOpen ? "rotate-180" : ""}`}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                    </svg>
                                </button>
                                {roleOpen && (
                                    <div className="absolute left-0 z-30 mt-2 w-full rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                                        {ROLE_OPTIONS.map((role) => (
                                            <button key={role.id} type="button" onClick={() => handleRoleSelect(role.id)} className={`w-full px-4 py-2 text-left text-sm transition-colors ${control === role.id ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}>
                                                {role.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block mb-2.5 text-sm font-medium text-slate-700">Profile Image</label>
                            {previewImage && (
                                <div className="mb-3">
                                    <img src={previewImage} alt="Profile Preview" className="w-16 h-16 rounded-full object-cover border border-slate-200 bg-slate-50" />
                                </div>
                            )}
                            <input type="file" accept="image/*" onChange={handleFileChange} className="cursor-pointer bg-white border border-slate-300 text-slate-600 text-sm rounded-lg block w-full file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"/>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name <span className="text-red-500">*</span></label>
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., John Doe" required className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address <span className="text-red-500">*</span></label>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g., john@example.com" required className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Current Password</label>
                            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Leave blank to keep current" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">New Password</label>
                            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        </div>
                    </div>

                    <div className="sticky bottom-0 z-20 flex items-center justify-end gap-3 px-4 md:px-6 py-4 border-t border-slate-200 bg-white">
                        <button type="button" onClick={handleClose} className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            {isSubmitting ? "Updating..." : "Update Account"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}