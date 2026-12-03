'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { button } from '@/components/ui'

const LINKS = [
    { href: '/', label: 'Beranda' },
    { href: '/penduduk', label: 'Data Penduduk' },
    { href: '/template', label: 'Template Surat' },
]

// Without a pathname (Suspense fallback) the links render with nothing marked active
function NavLinks({ pathname }: { pathname?: string }) {
    return (
        <nav aria-label="Utama" className="flex flex-col gap-0.5">
            {LINKS.map(({ href, label }) => {
                const active = pathname !== undefined &&
                    (href === '/' ? pathname === '/' : pathname.startsWith(href))
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-11 items-center rounded-md px-3 ${active
                            ? 'bg-teal-50 font-semibold text-teal-800'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        {label}
                    </Link>
                )
            })}
        </nav>
    )
}

// Desktop: links fill the sidebar, account at the bottom. Phone: a "Menu" button opens both below the top bar.
export function Nav({ pathname, account }: { pathname?: string; account: ReactNode }) {
    const links = <NavLinks pathname={pathname} />
    return (
        <>
            <div className="hidden md:mt-5 md:flex md:flex-1 md:flex-col">
                {links}
                <div className="mt-auto border-t border-slate-200 px-2 pt-3.5">{account}</div>
            </div>
            {/* key: remounting on navigation closes the menu */}
            <details key={pathname} className="group md:hidden">
                <summary className={`${button()} list-none [&::-webkit-details-marker]:hidden`}>
                    <span className="group-open:hidden">Menu</span>
                    <span className="hidden group-open:inline">Tutup</span>
                </summary>
                <div className="absolute inset-x-0 top-full z-20 border-b border-slate-200 bg-white px-3 pb-3 pt-2 shadow-md">
                    {links}
                    <div className="mt-2 border-t border-slate-200 px-1 pt-3">{account}</div>
                </div>
            </details>
        </>
    )
}

// Carries the current page so login can send the admin back to it
export function LoginLink() {
    const pathname = usePathname()
    const href = pathname === '/login' ? '/login' : `/login?next=${encodeURIComponent(pathname)}`
    return <Link href={href} className={`${button()} whitespace-nowrap px-3 text-sm`}>Masuk admin</Link>
}

export function ActiveNav({ account }: { account: ReactNode }) {
    return <Nav pathname={usePathname()} account={account} />
}
