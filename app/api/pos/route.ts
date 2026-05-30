import { inposdb } from "@/lib/inposdb"
import { randomUUID } from "crypto"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { cart, totalAmount, adminId } = body

    if (!cart || cart.length === 0) {
      return new NextResponse(JSON.stringify({ error: "Cart is empty" }), { status: 400 })
    }

    if (totalAmount === undefined || totalAmount === null) {
      return new NextResponse(JSON.stringify({ error: "Total amount is required" }), { status: 400 })
    }

    if (!adminId) {
      return new NextResponse(JSON.stringify({ error: "Missing adminId" }), { status: 400 })
    }

    for (const item of cart) {
      const variantId = item.variantId
      const requestedQty = Number(item.quantity)

      if (requestedQty <= 0) {
        return new NextResponse(JSON.stringify({ error: `Invalid quantity for item.` }), { status: 400 })
      }

      const [rows]: any = await inposdb.execute(
        `SELECT stock FROM variant WHERE id = ?`,
        [variantId]
      )

      if (!rows || rows.length === 0) {
        return new NextResponse(JSON.stringify({ error: `Variant not found.` }), { status: 404 })
      }

      const currentStock = Number(rows[0].stock)

      if (currentStock <= 0) {
        return new NextResponse(JSON.stringify({ error: `Item is out of stock.` }), { status: 400 })
      }

      if (currentStock < requestedQty) {
        return new NextResponse(JSON.stringify({ error: `Insufficient stock. Available: ${currentStock}` }), { status: 400 })
      }
    }

    const transactionId = randomUUID()
    await inposdb.execute(
      `INSERT INTO transactions (id, total_amount, sold_at, account_id) VALUES (?, ?, NOW(), ?)`,
      [transactionId, totalAmount, adminId]
    )

    for (const item of cart) {
      const itemId = randomUUID()
      const lineTotal = Number(item.price) * Number(item.quantity)
      const quantity = Number(item.quantity)
      await inposdb.execute(
        `INSERT INTO transaction_items (id, transaction_id, variant_id, quantity, line_total) VALUES (?, ?, ?, ?, ?)`,
        [itemId, transactionId, item.variantId, quantity, lineTotal]
      )

      await inposdb.execute(
        `UPDATE variant SET stock = stock - ? WHERE id = ?`,
        [quantity, item.variantId]
      )
    }

    return new NextResponse(JSON.stringify({ message: "Transaction recorded successfully", transactionId }), { status: 201 })
  } catch (error) {
    console.error("Error recording transaction:", error)
    return new NextResponse(JSON.stringify({ error: "Failed to record transaction" }), { status: 500 })
  }
}