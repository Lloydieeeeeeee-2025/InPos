"use client"
import { useEffect, useRef, useState } from "react"

interface AddAccountProps {
    isOpen: boolean
    onClose: () => void
    onSuccess?: (newAccount: any) => void
}

const ROLE_OPTIONS = [
    { id: 1, label: "Super Admin" },
    { id: 2, label: "Admin" },
    { id: 3, label: "Cashier" }
]

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = (error) => reject(error)
    })
}

export default function AddAccount({ isOpen, onClose, onSuccess = () => { } }: AddAccountProps) {
    const modalRef = useRef<HTMLDivElement>(null)
    const [isClosing, setIsClosing] = useState(false)
    const [isVisible, setIsVisible] = useState(false)
    const [roleOpen, setRoleOpen] = useState(false)

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        profile_picture: null as File | null,
        control: null as number | null
    })

    const [errors, setErrors] = useState<Record<string, string>>({})
    const [submitting, setSubmitting] = useState(false)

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
        setFormData({ name: "", email: "", password: "", profile_picture: null, control: null })
        setErrors({})

        setTimeout(() => {
            setIsClosing(false)
            onClose()
            document.body.style.overflow = "unset"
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
        return () => document.removeEventListener("keydown", handleEscape)
    }, [isOpen, isClosing])

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) handleClose()
    }

    const validateName = (name: string) => {
        if (!name.trim()) return "Full name is required"
        if (!/^[A-Za-z\s]+$/.test(name)) return "Name must only contain letters"
        return ""
    }

    const validateEmail = (email: string) => {
        if (!email.trim()) return "Email address is required"
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Invalid email format"
        return ""
    }

    const validatePassword = (password: string) => {
        if (!password) return "Password is required"
        if (password.length < 8) return "Password must be at least 8 characters"
        if (!/[A-Za-z]/.test(password)) return "Password must contain at least one letter"
        if (!/[0-9]/.test(password)) return "Password must contain at least one number"
        return ""
    }

    const validateProfilePicture = (file: File | null) => {
        if (!file) return "Profile image is required"
        if (!["image/jpeg", "image/png"].includes(file.type)) return "Only JPG or PNG files are allowed"
        return ""
    }

    const validateRole = (roleId: number | null) => {
        if (!roleId || !ROLE_OPTIONS.some(r => r.id === roleId)) return "Please select a valid role"
        return ""
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        if (errors[name]) {
            setErrors(prev => { const newErrors = { ...prev }; delete newErrors[name]; return newErrors })
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null
        setFormData(prev => ({ ...prev, profile_picture: file }))
        if (errors.profile_picture) {
            setErrors(prev => { const newErrors = { ...prev }; delete newErrors.profile_picture; return newErrors })
        }
    }

    const handleRoleSelect = (roleId: number) => {
        setFormData(prev => ({ ...prev, control: roleId }))
        setRoleOpen(false)
        if (errors.control) {
            setErrors(prev => { const newErrors = { ...prev }; delete newErrors.control; return newErrors })
        }
    }

    const handleBlur = (field: string, value: string | File | null | number) => {
        let error = ""
        switch (field) {
            case "name": error = validateName(value as string); break
            case "email": error = validateEmail(value as string); break
            case "password": error = validatePassword(value as string); break
            case "profile_picture": error = validateProfilePicture(value as File | null); break
            case "control": error = validateRole(value as number | null); break
        }
        setErrors(prev => ({ ...prev, [field]: error }))
    }

    const getRoleLabel = (roleId: number | null) => {
        if (!roleId) return "Select role"
        const role = ROLE_OPTIONS.find(r => r.id === roleId)
        return role ? role.label : "Select role"
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const newErrors: Record<string, string> = {}
        newErrors.name = validateName(formData.name)
        newErrors.email = validateEmail(formData.email)
        newErrors.password = validatePassword(formData.password)
        newErrors.profile_picture = validateProfilePicture(formData.profile_picture)
        newErrors.control = validateRole(formData.control)

        setErrors(newErrors)
        if (Object.values(newErrors).some(err => err)) return

        setSubmitting(true)

        try {
            let base64Image = null
            if (formData.profile_picture) {
                base64Image = await fileToBase64(formData.profile_picture)
            }

            const response = await fetch("/api/accounts/", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: formData.email,
                    name: formData.name,
                    password: formData.password,
                    profile_picture: base64Image,
                    last_seen: new Date().toISOString(),
                    control: formData.control
                })
            })

            const result = await response.json()

            if (!response.ok) {
                if (result.error === "Email already exists") {
                    setErrors(prev => ({ ...prev, email: "This email is already registered" }))
                } else {
                    setErrors(prev => ({ ...prev, submit: result.error || "Failed to create account" }))
                }
                return
            }

            onSuccess(result);
            handleClose()

        } catch (error) {
            setErrors(prev => ({ ...prev, submit: "Network error. Please try again." }))
        } finally {
            setSubmitting(false)
        }
    }

    if (!isOpen && !isClosing && !isVisible) return null

    return (
        <div className={`fixed inset-0 z-50 flex items-start justify-end transition-opacity duration-300 ease-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={handleBackdropClick} role="dialog" aria-modal="true" aria-labelledby="add-account-title">
            <div className="absolute inset-0 bg-black/10" />

            <div ref={modalRef} className={`relative w-full sm:w-[30vw] sm:min-w-[320px] max-w-full h-screen bg-white transform transition-transform duration-200 ease-out z-10 ${isClosing ? "animate-slideOutRight" : "animate-slideInRight"}`}>
                <div className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-white">
                    <h2 id="add-account-title" className="text-lg md:text-xl font-bold text-slate-900">Add New Account</h2>
                    <button onClick={handleClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(100vh-140px)] p-4 md:p-6 space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Role <span className="text-red-500">*</span></label>
                        <div className="relative w-full">
                            <button type="button" onClick={() => setRoleOpen(!roleOpen)} className="flex items-center justify-between w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-600 hover:text-slate-900">
                                <span>{getRoleLabel(formData.control)}</span>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${roleOpen ? "rotate-180" : ""}`}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                </svg>
                            </button>
                            {roleOpen && (
                                <div className="absolute left-0 z-30 mt-2 w-full rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                                    {ROLE_OPTIONS.map((role) => (
                                        <button key={role.id} type="button" onClick={() => handleRoleSelect(role.id)} className={`w-full px-4 py-2 text-left text-sm transition-colors ${formData.control === role.id ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}>
                                            {role.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        {errors.control && <p className="mt-1 text-xs text-red-500">{errors.control}</p>}
                    </div>

                    <div>
                        <label className="block mb-2.5 text-sm font-medium text-slate-700" htmlFor="file_input">Profile Image <span className="text-red-500">*</span></label>
                        <input className="cursor-pointer bg-white border border-slate-300 text-slate-900 text-sm rounded-lg block w-full placeholder:text-slate-400 file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm  file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-100" id="file_input" type="file" accept=".jpg,.png,image/jpeg,image/png" onChange={handleFileChange} onBlur={() => handleBlur("profile_picture", formData.profile_picture)} />
                        {errors.profile_picture && <p className="mt-1 text-xs text-red-500">{errors.profile_picture}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name <span className="text-red-500">*</span></label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} onBlur={() => handleBlur("name", formData.name)} placeholder="e.g., John Doe" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address <span className="text-red-500">*</span></label>
                        <input type="email" name="email" value={formData.email} onChange={handleChange} onBlur={() => handleBlur("email", formData.email)} placeholder="e.g., john@example.com" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
                        {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Password <span className="text-red-500">*</span></label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} onBlur={() => handleBlur("password", formData.password)} placeholder="Enter alphanumeric password" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:border-slate-300 focus:outline-none" />
                        {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
                    </div>

                    {errors.submit && <p className="text-sm text-red-500 bg-red-50 p-3 rounded-lg">{errors.submit}</p>}
                </form>

                <div className="sticky bottom-0 z-20 flex items-center justify-end gap-3 px-4 md:px-6 py-4 border-t border-slate-200 bg-white">
                    <button onClick={handleClose} className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
                    <button onClick={handleSubmit} disabled={submitting} className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                        {submitting ? "Creating..." : "Add Account"}
                    </button>
                </div>
            </div>
        </div>
    )
}