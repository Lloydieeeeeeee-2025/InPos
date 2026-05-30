import { NextResponse } from 'next/server';
import { inposdb } from '@/lib/inposdb';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const accountId = searchParams.get('accountId');

        if (!accountId) {
            return NextResponse.json(
                { error: 'Account ID is required' },
                { status: 400 }
            );
        }

        // Fetch transactions for the specific account
        const [transactions] = await inposdb.execute(
            `SELECT 
                t.id,
                t.total_amount,
                t.sold_at,
                t.account_id
            FROM transactions t
            WHERE t.account_id = ?
            ORDER BY t.sold_at DESC`,
            [accountId]
        );

        // Fetch transaction items for each transaction
        const transactionsWithItems = await Promise.all(
            (transactions as any[]).map(async (transaction) => {
                const [items] = await inposdb.execute(
                    `SELECT 
                        ti.quantity,
                        ti.line_total,
                        v.price,
                        v.net,
                        u.unit,
                        p.brand
                    FROM transaction_items ti
                    JOIN variant v ON ti.variant_id = v.id
                    LEFT JOIN products p ON v.product_id = p.id
                    LEFT JOIN units u ON v.unit_id = u.id
                    WHERE ti.transaction_id = ?
                    ORDER BY ti.id`,
                    [transaction.id]
                );

                return {
                    id: transaction.id,
                    date: new Date(transaction.sold_at).toLocaleString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                    }),
                    totalAmount: parseFloat(transaction.total_amount),
                    items: (items as any[]).map((item) => ({
                        name: `${item.net}${item.unit} ${item.brand}`,
                        qty: item.quantity,
                        price: parseFloat(item.price),
                        total: parseFloat(item.line_total),
                    })),
                };
            })
        );

        return NextResponse.json(transactionsWithItems);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        return NextResponse.json(
            { error: 'Failed to fetch transactions' },
            { status: 500 }
        );
    }
}