'use client'

import { renderAsync } from 'docx-preview'
import { useParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export function PrintDocument() {
    const { id } = useParams<{ id: string }>()
    const container = useRef<HTMLDivElement>(null)
    const [error, setError] = useState('')

    useEffect(() => {
        // In dev, React runs effects twice; this stops the first run from rendering a second copy
        let cancelled = false

        async function load() {
            try {
                const res = await fetch(`/api/penduduk/${id}/surat`)
                if (!res.ok) throw new Error(await res.text())
                const blob = await res.blob()
                if (cancelled || !container.current) return

                await renderAsync(blob, container.current, undefined, { inWrapper: false })
                if (!cancelled) window.print()
            } catch (e) {
                if (!cancelled) setError(e instanceof Error ? e.message : String(e))
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [id])

    return (
        <>
            {/* The document's own margins are inside the rendered page, so the printer adds none */}
            <style>{'@media print { @page { margin: 0 } }'}</style>

            <div className="flex gap-3 p-4 print:hidden">
                <button onClick={() => window.print()} className="rounded bg-blue-600 px-4 py-2 text-white">
                    Cetak
                </button>
                <a href="/penduduk" className="px-4 py-2">Kembali</a>
            </div>

            {error && <p role="alert" className="whitespace-pre-wrap p-4 text-red-600">{error}</p>}
            <div ref={container} />
        </>
    )
}