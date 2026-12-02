'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
    { href: '/', label: 'Beranda' },
    { href: '/penduduk', label: 'Data Penduduk' },
]

// Without a pathname (Suspense fallback) the links render with nothing marked active
export function NavLinks({ pathname }: { pathname?: string }) {
    return (
        <nav aria-label="Utama" className="flex">
            {LINKS.map(({ href, label }) => {
                const active = pathname !== undefined &&
                    (href === '/' ? pathname === '/' : pathname.startsWith(href))
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-11 items-center border-b-[3px] px-3 pt-[3px] text-sm sm:text-base ${active
                            ? 'border-accent font-semibold text-slate-900'
                            : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-slate-900'}`}
                    >
                        {label}
                    </Link>
                )
            })}
        </nav>
    )
}

export function ActiveNav() {
    return <NavLinks pathname={usePathname()} />
}
