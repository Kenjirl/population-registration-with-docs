'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

// Server actions redirect with ?pesan=<key>; this turns the key into a toast
const PESAN: Record<string, string> = {
    disimpan: 'Data penduduk berhasil disimpan.',
    dihapus: 'Data penduduk berhasil dihapus.',
    'template-diunggah': 'Template berhasil diunggah.',
    'template-dihapus': 'Template berhasil dihapus.',
}

export function Toast() {
    const pesan = useSearchParams().get('pesan')
    const pathname = usePathname()
    const router = useRouter()
    const [message, setMessage] = useState('')

    useEffect(() => {
        if (!pesan || !PESAN[pesan]) return
        // Set after mount, not during the first render, so the live region announces it
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMessage(PESAN[pesan])
        // Drop ?pesan= so a refresh or Back doesn't show it again
        const rest = new URLSearchParams(location.search)
        rest.delete('pesan')
        router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false })
    }, [pesan, pathname, router])

    useEffect(() => {
        if (!message) return
        const timer = setTimeout(() => setMessage(''), 5000)
        return () => clearTimeout(timer)
    }, [message])

    // The region is always there, so screen readers are already listening when the text arrives
    return (
        <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end print:hidden sm:left-auto">
            {message && (
                <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 py-2 pr-2 pl-4 text-sm text-emerald-900 shadow-lg transition duration-200 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none">
                    <p>{message}</p>
                    <button type="button" onClick={() => setMessage('')} aria-label="Tutup pesan"
                        className="grid size-9 shrink-0 place-items-center rounded-md text-lg leading-none hover:bg-emerald-100">
                        <span aria-hidden="true">×</span>
                    </button>
                </div>
            )}
        </div>
    )
}
