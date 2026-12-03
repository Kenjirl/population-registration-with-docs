'use client'

import { renderAsync } from 'docx-preview'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { button, PageHeader } from '@/components/ui'

export function PrintDocument() {
    const { id } = useParams<{ id: string }>()
    const template = useSearchParams().get('template')
    const container = useRef<HTMLDivElement>(null)
    const [error, setError] = useState('')
    const [ready, setReady] = useState(false)

    useEffect(() => {
        // In dev, React runs effects twice; this stops the first run from rendering a second copy
        let cancelled = false

        async function load() {
            try {
                const res = await fetch(`/api/penduduk/${id}/surat${template ? `?template=${encodeURIComponent(template)}` : ''}`)
                if (!res.ok) throw new Error(await res.text())
                const blob = await res.blob()
                if (cancelled || !container.current) return

                await renderAsync(blob, container.current, undefined, { inWrapper: false })
                if (cancelled) return
                setReady(true)

                // Print only once the letter is actually on screen: fonts loaded, then two frames so the browser has painted it
                await document.fonts.ready
                await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
                if (!cancelled) window.print()
            } catch (e) {
                if (!cancelled) setError(e instanceof Error ? e.message : String(e))
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [id, template])

    return (
        <>
            {/* The document's own margins are inside the rendered page, so the printer adds none */}
            <style>{'@media print { @page { margin: 0 } }'}</style>

            {/* Same frame as <Page>, but no padding on paper so the letter's own margins are the only ones */}
            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
                <div className="print:hidden">
                    <PageHeader
                        crumbs={[{ href: '/', label: 'Beranda' }, { href: '/penduduk', label: 'Data Penduduk' }, { label: 'Cetak' }]}
                        title="Cetak Surat"
                        actions={<>
                            <Link href="/penduduk" className={button()}>Kembali</Link>
                            <button onClick={() => window.print()} disabled={!ready} className={button('primary')}>Cetak surat</button>
                        </>}
                    />
                </div>

                {error && (
                    <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-900 print:hidden">
                        <p className="font-medium">Surat tidak bisa disiapkan.</p>
                        <p className="mt-0.5 whitespace-pre-wrap text-sm">{error}</p>
                    </div>
                )}

                {/* Desk: grey panel, each rendered page sits on it like a sheet of paper. On paper none of this shows. */}
                {/* Table shading from the template is dropped (!: it is an inline style), since browsers skip it on paper anyway */}
                <div className="[&_:is(table,td,th)]:bg-transparent! overflow-x-auto rounded-lg border border-slate-200 bg-slate-200 p-4 sm:p-8 print:overflow-visible print:rounded-none print:border-0 print:bg-transparent print:p-0">
                    {!ready && !error && <p role="status" className="py-24 text-center text-slate-700">Menyiapkan surat...</p>}
                    <div ref={container}
                        className="mx-auto flex w-fit flex-col gap-8 print:block [&>section.docx]:bg-[#fff] [&>section.docx]:text-black [&>section.docx]:shadow-[0_1px_3px_rgb(15_23_42/0.12),0_8px_24px_rgb(15_23_42/0.12)] print:[&>section.docx]:shadow-none" />
                </div>
            </main>
        </>
    )
}
