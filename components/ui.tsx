import Link from 'next/link'
import type { ReactNode } from 'react'

const BUTTON = {
    primary: 'border-accent bg-accent text-white hover:border-accent-hover hover:bg-accent-hover',
    secondary: 'border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50',
    danger: 'border-red-300 bg-white text-red-700 hover:border-red-400 hover:bg-red-50',
    dangerSolid: 'border-red-700 bg-red-700 text-white hover:border-red-800 hover:bg-red-800',
}

// Same look for <button> and <Link>: pass the result to className
export function button(kind: keyof typeof BUTTON = 'secondary') {
    return `inline-flex min-h-11 items-center justify-center rounded-md border px-4 font-medium active:translate-y-px disabled:opacity-60 ${BUTTON[kind]}`
}

export const input = 'block w-full min-h-11 rounded-md border border-slate-300 bg-white px-3 py-2 focus-visible:border-accent focus-visible:outline-offset-0'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <div className={`rounded-lg border border-slate-200 bg-white ${className}`}>{children}</div>
}

export function Badge({ children }: { children: ReactNode }) {
    return <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[13px] font-medium text-slate-700">{children}</span>
}

// Rows and templates made by the admin; guests can't change them
export const ADMIN_ONLY = 'Data ini dibuat admin. Hanya admin yang bisa mengubah atau menghapusnya.'

export function GuestPill() {
    return <span className="whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">by guest</span>
}

export function AdminPill() {
    return <span className="whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">by admin</span>
}

type Crumb = { href?: string; label: string }

export function PageHeader({ crumbs, title, description, actions }: {
    crumbs: Crumb[]
    title: string
    description?: string
    actions?: ReactNode
}) {
    return (
        <div className="mb-5">
            <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
                <ol className="flex flex-wrap gap-1.5">
                    {crumbs.map((c, i) => (
                        <li key={c.label} className="flex gap-1.5">
                            {i > 0 && <span aria-hidden="true">/</span>}
                            {c.href
                                ? <Link href={c.href} className="underline-offset-4 hover:text-slate-900 hover:underline">{c.label}</Link>
                                : <span aria-current="page">{c.label}</span>}
                        </li>
                    ))}
                </ol>
            </nav>
            <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-[26px]">{title}</h1>
                    {description && <p className="mt-1 text-slate-600">{description}</p>}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
        </div>
    )
}

// Page body width shared by every screen
export function Page({ children }: { children: ReactNode }) {
    return <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
}

// NIK = 6-digit area code, 6-digit birth date, 4-digit serial; grouping makes typos easier to spot
export function formatNik(nik: string) {
    return /^\d{16}$/.test(nik) ? `${nik.slice(0, 6)} ${nik.slice(6, 12)} ${nik.slice(12)}` : nik
}

export const formatTanggal = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
