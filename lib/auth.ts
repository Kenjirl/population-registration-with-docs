import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { connection } from 'next/server'

const COOKIE = 'sikep_admin'
const MAX_AGE = 8 * 60 * 60 // seconds

function sign(payload: string) {
    const secret = process.env.SESSION_SECRET
    if (!secret) throw new Error('SESSION_SECRET is not set')
    return createHmac('sha256', secret).update(payload).digest('base64url')
}

// Hashing first gives equal-length buffers, which timingSafeEqual requires
function same(a: string, b: string) {
    const hash = (s: string) => createHash('sha256').update(s).digest()
    return timingSafeEqual(hash(a), hash(b))
}

// Cookie value: "admin.<expiry ms>.<signature>"
export async function isAdmin() {
    const value = (await cookies()).get(COOKIE)?.value
    if (!value || !process.env.SESSION_SECRET) return false
    await connection() // the expiry check reads the clock, which Next only allows at request time
    const i = value.lastIndexOf('.')
    const payload = value.slice(0, i)
    const [role, expires] = payload.split('.')
    return i > 0 && role === 'admin' && Number(expires) > Date.now() && same(value.slice(i + 1), sign(payload))
}

export async function login(username: string, password: string) {
    const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env
    if (!ADMIN_USERNAME || !ADMIN_PASSWORD) return false
    // Compare both every time so the response time doesn't reveal which one was wrong
    const userOk = same(username, ADMIN_USERNAME)
    const passOk = same(password, ADMIN_PASSWORD)
    if (!userOk || !passOk) return false

    const payload = `admin.${Date.now() + MAX_AGE * 1000}`
    ;(await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: MAX_AGE,
    })
    return true
}

export async function logout() {
    (await cookies()).delete(COOKIE)
}
