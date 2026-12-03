'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { AdminPill, button } from '@/components/ui'

type Hasil = { id: string; nama: string; nik: string; created_by: string }
type Option = { href: string; label: string; hasil?: Hasil }

const PAGES: Option[] = [
    { href: '/', label: 'Beranda' },
    { href: '/penduduk', label: 'Data Penduduk' },
    { href: '/template', label: 'Template Surat' },
    { href: '/penduduk/baru', label: 'Tambah penduduk' },
]

// "3201011205900001" -> "320101 120590 0001", as in the list
const formatNik = (nik: string) => nik.replace(/^(\d{6})(\d{6})(\d+)$/, '$1 $2 $3')

// The server can't know the OS, so the hint is empty until the browser fills it in
const useShortcut = () => useSyncExternalStore(
    () => () => {},
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'),
    () => '',
)

// Native modal <dialog> with an ARIA combobox inside: focus stays in the input, arrows move aria-activedescendant
export function QuickSearch() {
    const router = useRouter()
    const dialog = useRef<HTMLDialogElement>(null)
    const id = useId()
    const shortcut = useShortcut()
    const [q, setQ] = useState('')
    const [results, setResults] = useState<Hasil[]>([])
    const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
    const [active, setActive] = useState(0)

    const term = q.trim().toLowerCase()
    const shown = term ? results : []
    const pages = PAGES.filter((p) => p.label.toLowerCase().includes(term))
    const options: Option[] = [
        ...shown.map((h) => ({ href: `/penduduk/${h.id}/edit`, label: h.nama, hasil: h })),
        ...pages,
    ]

    const open = () => {
        setQ('')
        setResults([])
        setActive(0)
        dialog.current?.showModal()
    }

    // ⌘K / Ctrl+K from any page
    useEffect(() => {
        const onKey = (e: globalThis.KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault()
                if (!dialog.current?.open) open()
            }
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [])

    // Search 200 ms after the last key; a newer search cancels the older one
    useEffect(() => {
        if (!term) return
        const ctrl = new AbortController()
        const timer = setTimeout(async () => {
            setStatus('loading')
            try {
                const res = await fetch(`/api/cari?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
                if (!res.ok) throw new Error(String(res.status))
                setResults(await res.json())
                setActive(0)
                setStatus('idle')
            } catch {
                if (!ctrl.signal.aborted) setStatus('error')
            }
        }, 200)
        return () => { clearTimeout(timer); ctrl.abort() }
    }, [term])

    const go = (option?: Option) => {
        if (!option) return
        dialog.current?.close()
        router.push(option.href)
    }

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        const n = options.length
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); setActive((i) => (i + 1) % n) }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); setActive((i) => (i - 1 + n) % n) }
        else if (e.key === 'Enter') { e.preventDefault(); go(options[active]) }
    }

    const optionId = (i: number) => `${id}-opt-${i}`
    const renderOption = (option: Option, i: number) => (
        <div key={option.href} id={optionId(i)} role="option" aria-selected={i === active}
            onMouseMove={() => setActive(i)} onClick={() => go(option)}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 ${i === active ? 'bg-teal-50 text-teal-900' : ''}`}>
            <span className="flex min-w-0 items-center gap-2">
                <span className="truncate">{option.label}</span>
                {option.hasil?.created_by === 'admin' && <AdminPill />}
            </span>
            {option.hasil && <span className="shrink-0 font-mono text-[13px] text-slate-600">{formatNik(option.hasil.nik)}</span>}
        </div>
    )

    const message = !term ? '' :
        status === 'loading' ? 'Mencari…' :
        status === 'error' ? 'Pencarian gagal. Coba lagi.' :
        `${shown.length} penduduk ditemukan`

    return (
        <>
            <button type="button" onClick={open} className={`${button()} gap-2 px-3 text-sm md:mt-4 md:justify-between`}>
                Cari cepat
                {shortcut && <kbd aria-hidden="true" className="hidden md:inline rounded border border-slate-300 px-1.5 font-sans text-xs text-slate-600">{shortcut}</kbd>}
            </button>

            <dialog ref={dialog} aria-label="Cari cepat"
                // a click on the backdrop lands on the dialog itself, not on its content
                onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
                className="mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-900/40">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4">
                    <input type="text" role="combobox" autoFocus value={q}
                        onChange={(e) => { setQ(e.target.value); setActive(0) }}
                        onKeyDown={onKeyDown}
                        aria-label="Cari nama, NIK, atau halaman"
                        aria-expanded={options.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list"
                        aria-activedescendant={options.length ? optionId(active) : undefined}
                        placeholder="Cari nama, NIK, atau halaman"
                        className="min-h-12 flex-1 bg-transparent outline-none" />
                    <kbd className="rounded border border-slate-300 px-1.5 font-sans text-xs text-slate-600">Esc</kbd>
                </div>

                <div id={`${id}-list`} role="listbox" aria-label="Hasil" className="max-h-[60vh] overflow-y-auto pb-2">
                    {term && (
                        <div role="group" aria-labelledby={`${id}-g1`}>
                            <div id={`${id}-g1`} className="px-4 pb-1 pt-3 text-xs text-slate-600">Penduduk</div>
                            {shown.map((_, i) => renderOption(options[i], i))}
                            {!shown.length && status === 'idle' && <p className="px-4 py-2 text-sm text-slate-600">Tidak ada penduduk yang cocok.</p>}
                        </div>
                    )}
                    {pages.length > 0 && (
                        <div role="group" aria-labelledby={`${id}-g2`} className={term ? 'mt-1 border-t border-slate-200' : ''}>
                            <div id={`${id}-g2`} className="px-4 pb-1 pt-3 text-xs text-slate-600">Halaman</div>
                            {pages.map((p, j) => renderOption(p, shown.length + j))}
                        </div>
                    )}
                </div>
                {/* aria-live: screen readers hear the result count without leaving the input */}
                <p role="status" className="sr-only">{message}</p>
                {status === 'error' && term && <p className="px-4 pb-3 text-sm text-red-700">{message}</p>}
            </dialog>
        </>
    )
}
