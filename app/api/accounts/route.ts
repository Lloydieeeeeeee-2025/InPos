import { inposdb } from "../../../lib/inposdb"
import bcrypt from 'bcrypt'
import { randomUUID } from "crypto"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { email, name, password, profile_picture, last_seen, control } = body

        const [uniqueEmail] = await inposdb.execute("SELECT `email` FROM `accounts` WHERE `email`=?", [email])
        if (Array.isArray(uniqueEmail) && uniqueEmail.length > 0) {
            return new NextResponse(JSON.stringify({ error: 'Email already exists' }), { status: 400 })
        }

        const hashPassword = await bcrypt.hash(password, 10)
        let profilePicBuffer = null
        if (profile_picture && typeof profile_picture === 'string') {
            const base64Data = profile_picture.includes(',') ? profile_picture.split(',')[1] : profile_picture
            profilePicBuffer = Buffer.from(base64Data, 'base64')
        }

        const query = 'INSERT INTO accounts (id, email, name, password, profile_picture, last_seen, control) VALUES (?, ?, ?, ?, ?, ?, ?)'
        const values = [randomUUID(), email, name, hashPassword, profilePicBuffer, last_seen, control]
        await inposdb.execute(query, values)

        return new NextResponse(JSON.stringify({ message: 'Account created successfully' }), { status: 201 })
    } catch (error) {
        console.error('Error creating account:', error)
        return new NextResponse(JSON.stringify({ error: 'Error creating account' }), { status: 500 })
    }
}

export async function GET() {
    try {
        const [rows] = await inposdb.execute("SELECT id, email, name, profile_picture, last_seen, control FROM accounts ORDER BY name ASC")
        const formattedRows = (rows as any[]).map(row => {
            if (row.profile_picture) {
                const buf = Buffer.isBuffer(row.profile_picture) ? row.profile_picture : Buffer.from(row.profile_picture)
                let mimeType = 'image/jpeg'
                if (buf.length > 3 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
                    mimeType = 'image/png'
                } else if (buf.length > 1 && buf[0] === 0xFF && buf[1] === 0xD8) {
                    mimeType = 'image/jpeg'
                }

                row.profile_picture = `data:${mimeType};base64,${buf.toString('base64')}`
            }
            return row
        })

        return new NextResponse(JSON.stringify(formattedRows), { status: 200, headers: { "Content-Type": "application/json" } })
    } catch (error) {
        console.error('Error fetching accounts:', error)
        return new NextResponse(JSON.stringify({ error: "Failed to fetch accounts" }), { status: 500, headers: { "Content-Type": "application/json" } })
    }
}

export async function DELETE(req: Request) {
    try {
        const body = await req.json()
        const { id } = body

        if (!id) {
            return new NextResponse(JSON.stringify({ error: 'Account ID is required' }), { status: 400 })
        }

        const [existing] = await inposdb.execute("SELECT `id` FROM `accounts` WHERE `id`=?", [id])
        if (Array.isArray(existing) && existing.length === 0) {
            return new NextResponse(JSON.stringify({ error: 'Account not found' }), { status: 404 })
        }

        await inposdb.execute("DELETE FROM `accounts` WHERE `id`=?", [id])

        return new NextResponse(JSON.stringify({ message: 'Account deleted successfully' }), { status: 200 })
    } catch (error) {
        console.error('Error deleting account:', error)
        return new NextResponse(JSON.stringify({ error: 'Error deleting account' }), { status: 500 })
    }
}

export async function PUT(req: Request) {
    try {
        const body = await req.json()
        const { id, email, name, control, password, newPassword, profile_picture } = body

        if (!id) {
            return new NextResponse(JSON.stringify({ error: 'Account ID is required' }), { status: 400 })
        }

        const [existing] = await inposdb.execute("SELECT * FROM accounts WHERE id = ?", [id])
        if (!Array.isArray(existing) || existing.length === 0) {
            return new NextResponse(JSON.stringify({ error: 'Account not found' }), { status: 404 })
        }
        const currentAccount = existing[0] as any

        if (email && email !== currentAccount.email) {
            const [uniqueEmail] = await inposdb.execute("SELECT id FROM accounts WHERE email = ? AND id != ?", [email, id])
            if (Array.isArray(uniqueEmail) && uniqueEmail.length > 0) {
                return new NextResponse(JSON.stringify({ error: 'Email already exists' }), { status: 400 })
            }
        }

        let hashPassword = currentAccount.password
        if (password && newPassword) {
            const isMatch = await bcrypt.compare(password, currentAccount.password)
            if (!isMatch) {
                return new NextResponse(JSON.stringify({ error: 'Current password is incorrect' }), { status: 400 })
            }
            hashPassword = await bcrypt.hash(newPassword, 10)
        } else if ((password && !newPassword) || (!password && newPassword)) {
            return new NextResponse(JSON.stringify({ error: 'Both current and new password must be provided to change password.' }), { status: 400 })
        }

        let profilePicBuffer = currentAccount.profile_picture
        if (profile_picture && typeof profile_picture === 'string' && profile_picture.startsWith('data:image')) {
            const base64Data = profile_picture.split(',')[1]
            profilePicBuffer = Buffer.from(base64Data, 'base64')
        }

        const query = 'UPDATE accounts SET email = ?, name = ?, control = ?, password = ?, profile_picture = ? WHERE id = ?'
        const values = [email || currentAccount.email, name || currentAccount.name, control !== undefined ? control : currentAccount.control, hashPassword, profilePicBuffer, id]

        await inposdb.execute(query, values)
        return new NextResponse(JSON.stringify({ message: 'Account updated successfully' }), { status: 200 })
    } catch (error) {
        console.error('Error updating account:', error)
        return new NextResponse(JSON.stringify({ error: 'Error updating account' }), { status: 500 })
    }
}
