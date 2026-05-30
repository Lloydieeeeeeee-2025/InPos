"use client"
import { useState, useEffect, useMemo, ChangeEvent } from "react"
import AddInventory from "@/components/inventory/addinventory"
import EditInventory from "@/components/inventory/editinventory"
import DeleteInventory from "@/components/inventory/deleteinventory"
import DailyRevenue from "@/components/inventory/dailyrevenue"

export default function Inventory() {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [isRevenueModalOpen, setIsRevenueModalOpen] = useState(false)
    const [selectedItem, setSelectedItem] = useState<any>(null)
    const [products, setProducts] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [currentPage, setCurrentPage] = useState<number>(1)
    const ITEMS_PER_PAGE = 10

    const fetchProducts = async () => {
        try {
            const res = await fetch("/api/inventory")
            const data = await res.json()
            if (Array.isArray(data)) setProducts(data)
        } catch (err) {
            console.error("Failed to fetch products", err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchProducts() }, [])

    const filteredProducts = useMemo(() => {
        if (!search.trim()) return products
        const query = search.toLowerCase()
        return products.filter(item => item.name?.toLowerCase().includes(query))
    }, [products, search])

    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)

    const paginatedProducts = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE
        return filteredProducts.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredProducts, currentPage])

    const handlePrev = () => setCurrentPage(p => Math.max(1, p - 1))
    const handleNext = () => setCurrentPage(p => Math.min(totalPages, p + 1))

    const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value)
        setCurrentPage(1)
    }

    const handleDelete = async () => {
        if (!selectedItem?.id) return
        try {
            const res = await fetch("/api/inventory", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: selectedItem.id })
            })
            if (res.ok) {
                setProducts(prev => prev.filter(p => p.id !== selectedItem.id))
                setIsDeleteModalOpen(false)
                setSelectedItem(null)
            }
        } catch (err) {
            console.error("Delete failed", err)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "In Stock": return "slate"
            case "Low Stock": return "slate"
            case "Out of Stock": return "slate"
            default: return "slate"
        }
    }

    return (
        <>
            <section className="relative flex flex-col rounded-xl bg-white border border-slate-300 bg-clip-border text-slate-600 flex-1 min-h-0 overflow-hidden">
                <div className="p-4 md:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300 flex-shrink-0">
                    <div>
                        <h6 className="text-lg md:text-xl font-bold text-slate-900">Product List</h6>
                        <p className="text-sm text-slate-500 mt-1">Manage your inventory items and stock levels.</p>
                    </div>
                    <span className="text-xs md:text-sm font-medium px-3 py-1 bg-slate-100 rounded-full text-slate-600">
                        Total: {filteredProducts.length} Items
                    </span>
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
                                <input type="text" placeholder="Search products..." value={search} onChange={handleSearchChange} className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 placeholder-slate-400 focus:outline-none" />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
                            <button onClick={() => setIsAddModalOpen(true)} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 whitespace-nowrap h-10">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Add Product
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto lg:overflow-y-auto sm:overflow-y-visible">
                    <table className="min-w-full leading-normal">
                        <thead>
                            <tr>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10"></th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Product</th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Price</th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10 hidden md:table-cell">Stock</th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Status</th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Action</th>
                                <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500">Loading...</td></tr>
                            ) : paginatedProducts.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500">{search ? "No products match your search" : "No products found"}</td></tr>
                            ) : (
                                paginatedProducts.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <button onClick={() => { setSelectedItem(item); setIsDeleteModalOpen(true) }} className="text-slate-400 hover:text-red-500 transition-colors focus:outline-none">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5m6 4.125 2.25 2.25m0 0 2.25 2.25M12 13.875l2.25-2.25M12 13.875l-2.25 2.25M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" />
                                                </svg>
                                            </button>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap font-medium">{item.name}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap font-medium">PHP {Number(item.price).toFixed(2)}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm hidden md:table-cell">
                                            <p className="text-slate-900 whitespace-nowrap">{item.stock}</p>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <span className={`relative inline-block px-3 py-1 font-semibold leading-tight text-${getStatusColor(item.status)}-900`}>
                                                <span aria-hidden className={`absolute inset-0 bg-${getStatusColor(item.status)}-200 opacity-50 rounded-full`}></span>
                                                <span className="relative text-xs">{item.status}</span>
                                            </span>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <button onClick={() => { setSelectedItem(item); setIsEditModalOpen(true) }} className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none">Edit</button>
                                        </td>
                                        <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                                            <div className="flex gap-2">
                                                <button onClick={() => { setSelectedItem(item); setIsRevenueModalOpen(true) }} className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none">Daily Revenue</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="px-5 py-4 bg-white border-t border-slate-300 flex flex-col xs:flex-row items-center justify-between gap-4 flex-shrink-0">
                    <span className="text-xs xs:text-sm text-slate-500">
                        Showing <span className="font-medium text-slate-900">{paginatedProducts.length > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}</span> to <span className="font-medium text-slate-900">{Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)}</span> of <span className="font-medium text-slate-900">{filteredProducts.length}</span> Entries
                    </span>
                    <div className="inline-flex rounded-md">
                        <button onClick={handlePrev} disabled={currentPage === 1} className="px-4 py-2 border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-l-md transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>
                        <button onClick={handleNext} disabled={currentPage === totalPages || totalPages === 0} className="px-4 py-2 border-t border-b border-r border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-r-md transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
                    </div>
                </div>
            </section>

            <AddInventory isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onAdded={fetchProducts} />
            <EditInventory isOpen={isEditModalOpen} onClose={() => { setIsEditModalOpen(false); setSelectedItem(null) }} item={selectedItem} onUpdated={fetchProducts} />
            <DeleteInventory isOpen={isDeleteModalOpen} onClose={() => { setIsDeleteModalOpen(false); setSelectedItem(null) }} onConfirm={handleDelete} />
            <DailyRevenue isOpen={isRevenueModalOpen} onClose={() => { setIsRevenueModalOpen(false); setSelectedItem(null) }} selectedItem={selectedItem} />
        </>
    )
}