import { inposdb } from "../../../lib/inposdb"
import { randomUUID } from "crypto"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')
  const variantId = searchParams.get('variantId')

  try {
    if (type === 'daily-revenue' && variantId) {
      const query = `
        SELECT DATE(t.sold_at) as sale_date, TIME(t.sold_at) as sale_time, ti.quantity, ti.line_total, t.id as transaction_id
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        WHERE ti.variant_id = ?
        ORDER BY t.sold_at DESC
      `
      const [rows] = await inposdb.execute(query, [variantId])
      
      const groupedData: Record<string, any> = {}
      ;(rows as any[]).forEach((row) => {
        const dateStr = row.sale_date
        if (!groupedData[dateStr]) {
          groupedData[dateStr] = {
            id: `REV-${dateStr}`,
            date: new Date(row.sale_date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
            totalAmount: 0,
            items: []
          }
        }
        groupedData[dateStr].totalAmount += Number(row.line_total)
        groupedData[dateStr].items.push({
          id: row.transaction_id,
          time: new Date(`1970-01-01T${row.sale_time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
          qty: row.quantity,
          total: Number(row.line_total)
        })
      })

      const result = Object.values(groupedData).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
      return new NextResponse(JSON.stringify(result), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    if (type === 'categories') {
      const [rows] = await inposdb.execute("SELECT id, category FROM categories ORDER BY category ASC")
      return new NextResponse(JSON.stringify(rows), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    if (type === 'units') {
      const [rows] = await inposdb.execute("SELECT id, unit FROM units ORDER BY unit ASC")
      return new NextResponse(JSON.stringify(rows), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    const query = `SELECT v.id, v.net, v.price, v.stock, v.low_stock_threshold, p.brand, p.category_id, i.unit FROM variant v LEFT JOIN products p ON v.product_id = p.id LEFT JOIN units i ON v.unit_id = i.id ORDER BY v.created_at DESC`
    const [rows] = await inposdb.execute(query)

    const formattedRows = (rows as any[]).map(row => {
      const parts = [row.brand, `${row.net ?? ''}${row.unit ?? ''}`].filter(Boolean)
      const name = parts.join(' ').replace(/\s+/g, ' ').trim()
      let status = 'In Stock'
      if (row.stock <= 0) status = 'Out of Stock'
      else if (row.low_stock_threshold != null && row.stock <= row.low_stock_threshold) status = 'Low Stock'
      return { id: row.id, name, price: row.price, stock: row.stock, status, low_stock_threshold: row.low_stock_threshold, category_id: row.category_id }
    })

    return new NextResponse(JSON.stringify(formattedRows), { status: 200, headers: { "Content-Type": "application/json" } })
  } catch (error) {
    console.error('Error fetching inventory:', error)
    return new NextResponse(JSON.stringify({ error: "Failed to fetch inventory" }), { status: 500, headers: { "Content-Type": "application/json" } })
  }
}

// ... POST, PUT, DELETE methods remain exactly as previously provided ...
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { product_id, category_id, unit_id, net, price, stock, low_stock_threshold } = body
    if (!product_id || price === undefined || stock === undefined || low_stock_threshold === undefined) return new NextResponse(JSON.stringify({ error: 'Missing required fields' }), { status: 400 })
    let finalProductId: string
    const [existingProducts] = await inposdb.execute("SELECT id FROM products WHERE brand = ?", [product_id])
    if (Array.isArray(existingProducts) && existingProducts.length > 0) {
      finalProductId = (existingProducts as any[])[0].id
      if (category_id) await inposdb.execute("UPDATE products SET category_id = ? WHERE id = ?", [category_id, finalProductId])
    } else {
      finalProductId = randomUUID()
      await inposdb.execute("INSERT INTO products (id, brand, category_id) VALUES (?, ?, ?)", [finalProductId, product_id, category_id || null])
    }
    const variantId = randomUUID()
    await inposdb.execute(`INSERT INTO variant (id, product_id, unit_id, net, price, stock, low_stock_threshold, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`, [variantId, finalProductId, unit_id || null, net || null, price, stock, low_stock_threshold])
    return new NextResponse(JSON.stringify({ message: 'Product variant added successfully' }), { status: 201 })
  } catch (error) {
    console.error('Error adding inventory:', error)
    return new NextResponse(JSON.stringify({ error: 'Error adding inventory' }), { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json()
    const { id, product_id, category_id, unit_id, net, price, stock, low_stock_threshold } = body
    if (!id) return new NextResponse(JSON.stringify({ error: 'Variant ID is required' }), { status: 400 })
    const [existing] = await inposdb.execute("SELECT * FROM variant WHERE id = ?", [id])
    if (!Array.isArray(existing) || existing.length === 0) return new NextResponse(JSON.stringify({ error: 'Variant not found' }), { status: 404 })
    const current = existing[0] as any
    let finalProductId = product_id
    if (product_id && typeof product_id === 'string' && product_id.length !== 36) {
      const [existingProducts] = await inposdb.execute("SELECT id FROM products WHERE brand = ?", [product_id])
      if (Array.isArray(existingProducts) && existingProducts.length > 0) finalProductId = (existingProducts as any[])[0].id
      else { finalProductId = randomUUID(); await inposdb.execute("INSERT INTO products (id, brand, category_id) VALUES (?, ?, ?)", [finalProductId, product_id, category_id || null]) }
    }
    if (finalProductId && category_id !== undefined) await inposdb.execute("UPDATE products SET category_id = ? WHERE id = ?", [category_id, finalProductId])
    await inposdb.execute(`UPDATE variant SET product_id = ?, unit_id = ?, net = ?, price = ?, stock = ?, low_stock_threshold = ?, updated_at = NOW() WHERE id = ?`, [finalProductId, unit_id ?? current.unit_id, net ?? current.net, price ?? current.price, stock ?? current.stock, low_stock_threshold ?? current.low_stock_threshold, id])
    return new NextResponse(JSON.stringify({ message: 'Variant updated successfully' }), { status: 200 })
  } catch (error) {
    console.error('Error updating inventory:', error)
    return new NextResponse(JSON.stringify({ error: 'Error updating inventory' }), { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json()
    const { id } = body
    if (!id) return new NextResponse(JSON.stringify({ error: 'Variant ID is required' }), { status: 400 })
    const [existing] = await inposdb.execute("SELECT id, product_id FROM variant WHERE id = ?", [id])
    if (!Array.isArray(existing) || existing.length === 0) return new NextResponse(JSON.stringify({ error: 'Variant not found' }), { status: 404 })
    const variant = existing[0] as any
    const productIdToDeleteCheck = variant.product_id
    await inposdb.execute("DELETE FROM variant WHERE id = ?", [id])
    const [remainingVariants] = await inposdb.execute("SELECT id FROM variant WHERE product_id = ?", [productIdToDeleteCheck])
    if (!Array.isArray(remainingVariants) || remainingVariants.length === 0) await inposdb.execute("DELETE FROM products WHERE id = ?", [productIdToDeleteCheck])
    return new NextResponse(JSON.stringify({ message: 'Variant deleted successfully' }), { status: 200 })
  } catch (error) {
    console.error('Error deleting inventory:', error)
    return new NextResponse(JSON.stringify({ error: 'Error deleting inventory' }), { status: 500 })
  }
}