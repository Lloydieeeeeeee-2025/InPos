import { inposdb } from "../../../lib/inposdb"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url)

    const month = searchParams.get('month') || 'All'
    const year = searchParams.get('year') || new Date().getFullYear().toString()
    const sortBy = searchParams.get('sortBy') || 'top'

    try {
        let dateFilter = ''
        let dateParams: any[] = []

        if (month !== 'All') {
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            const monthIndex = monthNames.indexOf(month.trim()) + 1

            dateFilter = 'WHERE YEAR(t.sold_at) = ? AND MONTH(t.sold_at) = ?'
            dateParams = [parseInt(year), monthIndex]
        } else {
            dateFilter = 'WHERE YEAR(t.sold_at) = ?'
            dateParams = [parseInt(year)]
        }

        const chartQuery = `
      SELECT 
        DAY(t.sold_at) as day,
        SUM(t.total_amount) as daily_revenue,
        COUNT(t.id) as daily_transactions
      FROM transactions t
      ${dateFilter}
      GROUP BY DAY(t.sold_at)
      ORDER BY DAY(t.sold_at) ASC
    `
        const [chartRows] = await inposdb.execute(chartQuery, dateParams)

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        const daysInMonth = month !== 'All'
            ? new Date(parseInt(year), monthNames.indexOf(month.trim()) + 1, 0).getDate()
            : 31
        const categories: string[] = []
        const revenueData: number[] = []
        const transactionsData: number[] = []

        for (let i = 1; i <= daysInMonth; i++) {
            categories.push(`${i}`)
            revenueData.push(0)
            transactionsData.push(0)
        }

        const typedChartRows = chartRows as any[]
        typedChartRows.forEach((row) => {
            const dayIndex = row.day - 1
            if (dayIndex >= 0 && dayIndex < daysInMonth) {
                revenueData[dayIndex] = parseFloat(row.daily_revenue || 0)
                transactionsData[dayIndex] = parseInt(row.daily_transactions || 0)
            }
        })
        const chartSeries = [
            { name: "Revenue", data: revenueData },
            { name: "Total Transactions", data: transactionsData }
        ]
        let productOrderBy = 'SUM(ti.line_total) DESC'

        if (sortBy === 'quantity') {
            productOrderBy = 'SUM(ti.quantity) DESC'
        } else if (sortBy === 'transactions') {
            productOrderBy = 'COUNT(DISTINCT t.id) DESC'
        }

        const productQuery = `
      SELECT 
        p.brand as product_name,
        SUM(ti.line_total) as total_revenue,
        SUM(ti.quantity) as total_quantity,
        COUNT(DISTINCT t.id) as total_transactions
      FROM transactions t
      JOIN transaction_items ti ON t.id = ti.transaction_id
      JOIN variant v ON ti.variant_id = v.id
      JOIN products p ON v.product_id = p.id
      ${dateFilter}
      GROUP BY p.id, p.brand
      ORDER BY ${productOrderBy}
      LIMIT 10
    `

        const [productRows] = await inposdb.execute(productQuery, dateParams)
        const typedProductRows = productRows as any[]

        const topProducts = typedProductRows.map((row) => ({
            product: row.product_name,
            revenue: parseFloat(row.total_revenue || 0),
            quantity: parseInt(row.total_quantity || 0),
            transactions: parseInt(row.total_transactions || 0)
        }))

        const statsQuery = `
      SELECT 
        SUM(t.total_amount) as current_revenue,
        COUNT(t.id) as current_transactions
      FROM transactions t
      ${dateFilter}
    `
        const [statsRows] = await inposdb.execute(statsQuery, dateParams)
        const currentStats = (statsRows as any[])[0]

        const currentRevenue = parseFloat(currentStats.current_revenue || 0)
        const currentTransactions = parseInt(currentStats.current_transactions || 0)

        let hoursInPeriod = 0
        if (month !== 'All') {
            const days = new Date(parseInt(year), monthNames.indexOf(month.trim()) + 1, 0).getDate()
            hoursInPeriod = days * 24
        } else {
            hoursInPeriod = 365 * 24
        }

        const avgSalePerHour = hoursInPeriod > 0 ? currentRevenue / hoursInPeriod : 0
        const avgTransactionsPerHour = hoursInPeriod > 0 ? currentTransactions / hoursInPeriod : 0

        let lastMonthRevenue = 0
        if (month !== 'All') {
            const currentMonthIndex = monthNames.indexOf(month.trim()) + 1
            let lastMonthIndex = currentMonthIndex - 1
            let lastMonthYear = parseInt(year)

            if (lastMonthIndex === 0) {
                lastMonthIndex = 12
                lastMonthYear -= 1
            }

            const lastMonthQuery = `
        SELECT SUM(total_amount) as revenue
        FROM transactions
        WHERE YEAR(sold_at) = ? AND MONTH(sold_at) = ?
      `
            const [lastMonthRows] = await inposdb.execute(lastMonthQuery, [lastMonthYear, lastMonthIndex])
            const lastMonthData = (lastMonthRows as any[])[0]
            lastMonthRevenue = parseFloat(lastMonthData.revenue || 0)
        }

        return new NextResponse(JSON.stringify({
            chart: {
                categories,
                series: chartSeries
            },
            topProducts,
            stats: {
                avgSalePerHour: parseFloat(avgSalePerHour.toFixed(2)),
                avgTransactionsPerHour: parseFloat(avgTransactionsPerHour.toFixed(2)),
                currentRevenue: parseFloat(currentRevenue.toFixed(2)),
                lastMonthRevenue: parseFloat(lastMonthRevenue.toFixed(2))
            }
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
        })

    } catch (error) {
        console.error("Dashboard API Error:", error)
        return new NextResponse(JSON.stringify({ error: "Failed to fetch dashboard data" }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
        })
    }
}