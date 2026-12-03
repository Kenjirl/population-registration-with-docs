'use server'

import { redirect } from 'next/navigation'
import { login, logout } from '@/lib/auth'

// Only same-site paths: "//evil.com" or "/\evil.com" would leave the site
function safePath(next: FormDataEntryValue | null) {
    const path = String(next ?? '')
    return /^\/(?![/\\])/.test(path) ? path : '/'
}

export async function loginAction(_prev: { error: string }, formData: FormData) {
    const ok = await login(String(formData.get('username') ?? ''), String(formData.get('password') ?? ''))
    if (!ok) return { error: 'Nama pengguna atau kata sandi salah.' }
    redirect(safePath(formData.get('next')))
}

// Changing a cookie in an action re-renders the current page, so the sidebar updates by itself
export async function logoutAction() {
    await logout()
}
