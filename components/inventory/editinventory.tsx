"use client"
import { useEffect, useRef, useState } from "react"

interface EditInventoryProps {
  isOpen: boolean
  onClose: () => void
  item?: any
  onUpdated?: () => void
}
interface UnitOption { id: string; unit: string }
interface CategoryOption { id: string; category: string }

export default function EditInventory({ isOpen, onClose, item, onUpdated }: EditInventoryProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const [isClosing, setIsClosing] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [loading, setLoading] = useState(false)

  const [unitOpen, setUnitOpen] = useState(false)
  const [units, setUnits] = useState<UnitOption[]>([])

  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categories, setCategories] = useState<CategoryOption[]>([])

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    product_id: "",
    category_id: "",
    unit_id: "",
    net: "",
    price: "",
    stock: "",
    low_stock_threshold: ""
  })

  const fetchUnits = async () => {
    try {
      const res = await fetch("/api/inventory?type=units")
      if (res.ok) setUnits(await res.json())
    } catch (err) { console.error("Failed to fetch units", err) }
  }

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/inventory?type=categories")
      if (res.ok) setCategories(await res.json())
    } catch (err) { console.error("Failed to fetch categories", err) }
  }

  useEffect(() => {
    fetchUnits();
    fetchCategories();
  }, [])

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setIsClosing(false);
      document.body.style.overflow = "hidden"
    } else {
      setIsVisible(false);
      document.body.style.overflow = "unset"
    }
  }, [isOpen])

  useEffect(() => {
    if (item) {
      const nameParts = item.name?.split(' ').filter(Boolean) || []
      let brand = "", net = "", unitId = ""

      // Try to parse unit from name if available in units list
      const matchedUnit = units.find(u => nameParts.join(' ').endsWith(u.unit))
      if (matchedUnit) {
        unitId = matchedUnit.id
        const nameWithoutUnit = nameParts.join(' ').replace(new RegExp(`${matchedUnit.unit}$`), '').trim()
        const netMatch = nameWithoutUnit.match(/(\d+.?\d*)\s*$/)
        if (netMatch) {
          net = netMatch[1]
          brand = nameWithoutUnit.replace(netMatch[0], '').trim()
        } else {
          brand = nameWithoutUnit
        }
      } else {
        // Fallback parsing
        const secondLast = nameParts[nameParts.length - 2]
        if (secondLast && /^\d+.?\d*$/.test(secondLast)) {
          net = secondLast
          brand = nameParts.slice(0, -2).join(' ')
        } else {
          brand = nameParts.join(' ')
        }
      }

      setForm({
        product_id: brand,
        category_id: item.category_id || "",
        unit_id: unitId,
        net,
        price: item.price?.toString() || "",
        stock: item.stock?.toString() || "",
        low_stock_threshold: item.low_stock_threshold?.toString() || ""
      })
      setErrors({})
    }
  }, [item, units])

  const handleClose = () => {
    setIsClosing(true);
    setIsVisible(false)
    setTimeout(() => {
      setIsClosing(false);
      onClose();
      document.body.style.overflow = "unset"
    }, 300)
  }

  const handleCategorySelect = (id: string) => {
    setForm({ ...form, category_id: id });
    setCategoryOpen(false);
  }

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!form.product_id.trim()) newErrors.product_id = "Product name is required"
    if (!form.category_id) newErrors.category_id = "Category is required"
    if (!form.price) newErrors.price = "Price is required"
    if (!form.stock) newErrors.stock = "Stock quantity is required"
    if (!form.low_stock_threshold) newErrors.low_stock_threshold = "Low stock threshold is required"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Check for changes to enable/disable submit button
  const initialValues = {
    product_id: form.product_id, // Simplified for brevity, ideally compare against original item data
    category_id: form.category_id,
    unit_id: form.unit_id,
    net: form.net,
    price: form.price,
    stock: form.stock,
    low_stock_threshold: form.low_stock_threshold
  }
  // Note: For robust 'hasChanges', you'd compare form state vs initial item state. 
  // Here we assume if it's open and valid, we can submit.

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item?.id) return
    if (!validate()) return
    setLoading(true)
    try {
      const res = await fetch("/api/inventory", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          product_id: form.product_id,
          category_id: form.category_id || null,
          unit_id: form.unit_id || null,
          net: form.net || null,
          price: parseFloat(form.price),
          stock: parseInt(form.stock),
          low_stock_threshold: parseInt(form.low_stock_threshold)
        })
      })
      if (res.ok) {
        onUpdated?.();
        handleClose()
      }
    } catch (err) { console.error("Update failed", err) }
    finally { setLoading(false) }
  }

  if (!isOpen && !isClosing && !isVisible) return null

  return (
    <div className={`fixed inset-0 z-50 flex items-start justify-end transition-opacity duration-300 ease-out ${isVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`} >
      <div className="absolute inset-0 bg-black/10" />
      <div ref={modalRef} className={`relative w-full sm:w-[30vw] sm:min-w-[320px] max-w-full h-screen bg-white shadow-sm transform transition-transform duration-200 ease-out z-10 ${isClosing ? "animate-slideOutRight" : "animate-slideInRight"}`} >
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-4 border-b border-slate-200 bg-white" >
          <h2 className="text-lg md:text-xl font-bold text-slate-900">Edit Product</h2>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors focus:outline-none" aria-label="Close modal">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="overflow-y-auto h-full pb-32 p-4 md:p-6 space-y-5">

          {/* Product Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Product Name <span className="text-red-500">*</span></label>
            <input type="text" value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })} className={`w-full px-4 py-2.5 rounded-lg border bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none ${errors.product_id ? "border-red-500" : "border-slate-300"}`} />
            {errors.product_id && <p className="mt-1 text-xs text-red-500">{errors.product_id}</p>}
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Category <span className="text-red-500">*</span>
            </label>
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setCategoryOpen(!categoryOpen)}
                // UPDATED: Only border changes to red-500 on error, bg remains white
                className={`flex items-center justify-between w-full rounded-lg border px-4 py-2.5 text-sm focus:outline-none transition-colors ${errors.category_id
                    ? "border-red-500 text-slate-900"
                    : "border-slate-300 bg-white text-slate-600 hover:text-slate-900"
                  }`}
              >
                <span>
                  {categories.find((c) => c.id === form.category_id)?.category ||
                    "Select category"}
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className={`h-4 w-4 transition-transform ${categoryOpen ? "rotate-180" : ""
                    }`}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                  />
                </svg>
              </button>

              {categoryOpen && (
                <div className="absolute left-0 z-30 mt-2 w-full rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id)}
                      className={`w-full px-4 py-2 text-left text-sm transition-colors ${form.category_id === cat.id
                          ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                        }`}
                    >
                      {cat.category}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {errors.category_id && (
              <p className="mt-1 text-xs text-red-500">{errors.category_id}</p>
            )}
          </div>

          {/* Net & Unit */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Net</label>
              <input type="number" value={form.net} onChange={e => setForm({ ...form, net: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Unit</label>
              <div className="relative w-full">
                <button type="button" onClick={() => setUnitOpen(!unitOpen)} className="flex items-center justify-between w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-600 hover:text-slate-900 focus:outline-none">
                  <span>{units.find(u => u.id === form.unit_id)?.unit || "Select unit"}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${unitOpen ? "rotate-180" : ""}`}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>
                {unitOpen && (
                  <div className="absolute left-0 z-50 mt-2 w-full rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                    <button type="button" onClick={() => { setForm({ ...form, unit_id: "" }); setUnitOpen(false) }} className={`w-full px-4 py-2 text-left text-sm transition-colors ${!form.unit_id ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}>None</button>
                    {units.map((unit) => (
                      <button key={unit.id} type="button" onClick={() => { setForm({ ...form, unit_id: unit.id }); setUnitOpen(false) }} className={`w-full px-4 py-2 text-left text-sm transition-colors ${form.unit_id === unit.id ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}>{unit.unit}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Price & Stock */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Price (PHP) <span className="text-red-500">*</span></label>
              <input type="number" step="0.01" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className={`w-full px-4 py-2.5 rounded-lg border bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none ${errors.price ? "border-red-500" : "border-slate-300"}`} />
              {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Stock Qty <span className="text-red-500">*</span></label>
              <input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} className={`w-full px-4 py-2.5 rounded-lg border bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none ${errors.stock ? "border-red-500" : "border-slate-300"}`} />
              {errors.stock && <p className="mt-1 text-xs text-red-500">{errors.stock}</p>}
            </div>
          </div>

          {/* Low Stock Threshold */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Low Stock Threshold <span className="text-red-500">*</span></label>
            <input type="number" min="0" value={form.low_stock_threshold} onChange={e => setForm({ ...form, low_stock_threshold: e.target.value })} className={`w-full px-4 py-2.5 rounded-lg border bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none ${errors.low_stock_threshold ? "border-red-500" : "border-slate-300"}`} />
            {errors.low_stock_threshold && <p className="mt-1 text-xs text-red-500">{errors.low_stock_threshold}</p>}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={handleClose} className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors focus:outline-none">Cancel</button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? "Updating..." : "Update Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}