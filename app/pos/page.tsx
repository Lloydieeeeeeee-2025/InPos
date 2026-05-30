"use client"
import { useState, useEffect } from "react"
import ConfirmationModal from "@/components/pos/confirmation"

interface Product { id: string, name: string, price: number | string, stock: number, status: string }

interface CartItem { variantId: string, name: string, price: number, quantity: number }

interface Errors { product?: string, quantity?: string }

export default function POS() {
  const [isProductOpen, setIsProductOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState<string>("")
  const [cart, setCart] = useState<CartItem[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [lastTransactionId, setLastTransactionId] = useState<string | null>(null)
  useEffect(() => {
    fetch("/api/inventory").then(res => res.json()).then(data => setProducts(data)).catch(err => console.error("Failed to fetch inventory:", err))
  }, [])
  const qtyNum = parseInt(quantity)
  const isAddDisabled = !selectedProduct || !quantity || isNaN(qtyNum) || qtyNum < 1
  const isCheckoutDisabled = cart.length === 0

  function handleAdd() {
    if (isAddDisabled) return
    const newErrors: Errors = {}
    if (!selectedProduct) { newErrors.product = "Please select a product." }
    const qtyNum = parseInt(quantity)
    if (!quantity || isNaN(qtyNum) || qtyNum < 1) { newErrors.quantity = "Please enter a valid quantity." } else if (selectedProduct) {
      if (selectedProduct.stock <= 0) { newErrors.quantity = "This product is out of stock." } else if (qtyNum > selectedProduct.stock) { newErrors.quantity = `Insufficient stock. Only ${selectedProduct.stock} available.` } else {
        const existingItem = cart.find(item => item.variantId === selectedProduct.id)
        if (existingItem) {
          const potentialTotalQty = existingItem.quantity + qtyNum
          if (potentialTotalQty > selectedProduct.stock) { newErrors.quantity = `Cannot add ${qtyNum}. You already have ${existingItem.quantity} in cart. Total stock available: ${selectedProduct.stock}.` }
        }
      }
    }
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return }
    setErrors({})
    const numericPrice = parseFloat(String(selectedProduct!.price))
    const finalQty = parseInt(quantity)
    setCart(prev => {
      const existing = prev.find(item => item.variantId === selectedProduct!.id)
      if (existing) { return prev.map(item => item.variantId === selectedProduct!.id ? { ...item, quantity: item.quantity + finalQty } : item) }
      return [...prev, { variantId: selectedProduct!.id, name: selectedProduct!.name, price: numericPrice, quantity: finalQty }]
    })
    setSelectedProduct(null)
    setQuantity(" ")
  }

  function handleRemove(variantId: string) { setCart(prev => prev.filter(item => item.variantId !== variantId)) }
  function handleQuantityChange(variantId: string, qty: number) {
    if (qty < 1) return
    const item = cart.find(i => i.variantId === variantId)
    const product = products.find(p => p.id === variantId)
    if (item && product && qty > product.stock) { return }
    setCart(prev => prev.map(item => item.variantId === variantId ? { ...item, quantity: qty } : item))
  }
  const totalAmount = cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0)

  async function handleCheckout() {
    if (cart.length === 0) return
    const adminId = localStorage.getItem("adminId")
    if (!adminId) { return }
    const res = await fetch("/api/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cart, totalAmount, adminId }) })
    if (res.ok) {
      const data = await res.json()
      setLastTransactionId(data.transactionId)
      setShowConfirmation(true)
      setCart([])
      setSelectedProduct(null)
      setQuantity(" ")
      setErrors({})
      fetch("/api/inventory").then(res => res.json()).then(data => setProducts(data)).catch(err => console.error("Failed to refresh inventory:", err))
    }
  }
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px] items-start lg:items-stretch min-h-full">

        <section className="relative flex flex-col rounded-xl border border-slate-300 bg-white bg-clip-border text-slate-600 lg:h-full">
          <div className="relative p-4 md:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300 flex-shrink-0">
            <div><h2 className="text-lg md:text-xl font-bold text-slate-900">Process Sale</h2><p className="text-sm text-slate-600 mt-1">Add products to cart, confirm quantity, and record transaction.</p></div>
          </div>

          <div className="p-4 md:p-6 grid gap-3 sm:grid-cols-[1fr_140px_auto] flex-shrink-0">
            <div>
              <div className="relative">
                <button type="button" onClick={() => setIsProductOpen(!isProductOpen)} className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-transparent px-4 py-2 text-sm text-slate-600 hover:text-slate-900 focus:outline-none ${errors.product ? "border-red-500" : "border-slate-300"}`}>
                  <span className="truncate">{selectedProduct ? selectedProduct.name : "Choose an item..."}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${isProductOpen ? "rotate-180" : " "}`}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                </button>
                {isProductOpen && (
                  <div className="absolute left-0 z-11 mt-2 w-full min-w-[200px] rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                    {products.map(product => (
                      <button key={product.id} type="button" onClick={() => { setSelectedProduct(product); setIsProductOpen(false); }} className={`w-full px-4 py-2 text-left text-sm transition-colors ${selectedProduct?.id === product.id ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`}>
                        {product.name} <span className="text-xs text-slate-400 ml-2">(Stock: {product.stock})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.product && <p className="mt-1 text-xs text-red-500">{errors.product}</p>}
            </div>
            <div>
              <input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="Qty" className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-600 outline-none ${errors.quantity ? "border-red-500" : "border-slate-300"}`} />
              {errors.quantity && <p className="mt-1 text-xs text-red-500">{errors.quantity}</p>}
            </div>

            <button type="button" onClick={handleAdd} disabled={isAddDisabled} className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors self-start ${isAddDisabled ? "bg-slate-400 cursor-not-allowed opacity-50" : "bg-slate-900 hover:bg-slate-800"}`}>
              Add
            </button>
          </div>

          <div className="flex-1 flex flex-col pb-4 overflow-hidden">
            <div className="flex-1 overflow-y-auto">
              <table className="min-w-full leading-normal">
                <thead>
                  <tr>
                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10"></th>
                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Product</th>
                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Qty</th>
                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Unit Price</th>
                    <th className="px-5 py-3 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map(item => (
                    <tr key={item.variantId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                        <button type="button" onClick={() => handleRemove(item.variantId)} className="rounded-lg px-2 py-1 text-xs text-red-400 transition-colors focus:outline-none">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5"><path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" /></svg>
                        </button>
                      </td>
                      <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                        <p className="text-slate-900 whitespace-nowrap font-medium">{item.name}</p>
                      </td>
                      <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                        <input className="text-slate-700 whitespace-nowrap focus:outline-none w-16 border border-slate-300 rounded px-1" type="number" min="1" value={item.quantity} onChange={e => handleQuantityChange(item.variantId, Number(e.target.value))} />
                      </td>
                      <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                        <p className="text-slate-700 whitespace-nowrap">PHP {Number(item.price).toFixed(2)}</p>
                      </td>
                      <td className="px-5 py-5 border-b border-slate-300 bg-white text-sm">
                        <p className="text-slate-700 whitespace-nowrap">PHP {(Number(item.price) * item.quantity).toFixed(2)}</p>
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-400">No items added yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <aside className="rounded-xl border border-slate-300 bg-white bg-clip-border text-slate-600 p-4 lg:w-[360px] self-start">
          <h3 className="text-base font-semibold text-slate-900">Summary</h3>
          <p className="mt-3 text-sm text-slate-600">Total Amount</p>
          <p className="text-3xl font-bold text-slate-900">PHP {totalAmount.toFixed(2)}</p>
          <button type="button" onClick={handleCheckout} disabled={isCheckoutDisabled} className={`mt-5 w-full rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors ${isCheckoutDisabled ? "bg-emerald-300 cursor-not-allowed opacity-50" : "bg-emerald-600 hover:bg-emerald-500"}`}>
            Checkout
          </button>
        </aside>

      </div>
      <ConfirmationModal isOpen={showConfirmation} transactionId={lastTransactionId || undefined} onConfirm={() => setShowConfirmation(false)} onClose={() => setShowConfirmation(false)} />
    </>
  )
}