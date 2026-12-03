'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLayoutEffect, useRef, useState, useTransition, type ComponentProps, type MouseEvent, type ReactNode } from 'react'

// True when this tab opened the drawer with a click, so closing can step Back instead of adding a history entry
let openedHere = false
// True while a skeleton drawer is up: the real one then takes its place without sliding in a second time
let skipEntry = false

const withLihat = (id: string | null) => {
    const params = new URLSearchParams(location.search)
    if (id) params.set('lihat', id)
    else params.delete('lihat')
    return params.size ? `${location.pathname}?${params}` : location.pathname
}

// The name link: its href (the edit page) is the no-JS fallback; with JS a plain click opens the drawer instead
export function QuickViewLink({ id, ...props }: ComponentProps<typeof Link> & { id: string }) {
    const router = useRouter()
    const [loading, startTransition] = useTransition()
    const open = (e: MouseEvent<HTMLAnchorElement>) => {
        // new tab, new window, etc. keep the normal link
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        openedHere = true
        skipEntry = true
        startTransition(() => router.push(withLihat(id), { scroll: false }))
    }
    return (
        <>
            <Link {...props} data-lihat={id} onClick={open} />
            {/* the server renders the real drawer; until it arrives, this one opens at once with a skeleton */}
            {loading && (
                <QuickViewDrawer id={id} labelledBy={`memuat-${id}`} loading>
                    <div aria-busy="true" className="flex h-full flex-col">
                        <h2 id={`memuat-${id}`} className="sr-only">Memuat data penduduk</h2>
                        <div className="border-b border-slate-200 p-5">
                            <div className="h-6 w-48 rounded bg-slate-200" />
                            <div className="mt-2 h-4 w-40 rounded bg-slate-100" />
                        </div>
                        <div className="space-y-4 p-5">
                            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                                <div key={i} className="flex gap-4">
                                    <div className="h-4 w-28 rounded bg-slate-100" />
                                    <div className="h-4 flex-1 rounded bg-slate-200" />
                                </div>
                            ))}
                        </div>
                    </div>
                </QuickViewDrawer>
            )}
        </>
    )
}

// Native modal <dialog>: the browser traps focus, makes the page inert, and closes on Escape
// loading: the skeleton stand-in, which can't be closed since the URL hasn't changed yet
export function QuickViewDrawer({ id, labelledBy, loading, children }: { id: string; labelledBy: string; loading?: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null)
    const hidden = useRef(false)
    const router = useRouter()
    const [instant] = useState(() => !loading && skipEntry)

    useLayoutEffect(() => {
        const dialog = ref.current
        hidden.current = false
        if (!loading) skipEntry = false
        if (dialog && !dialog.open) dialog.showModal()
        return () => {
            // Next keeps a left page mounted but hidden (cacheComponents' <Activity>): an open modal would leave
            // the next page inert, so close it here; hidden stops onClose from navigating back
            hidden.current = true
            dialog?.close()
            // Runs on ×, Escape and Back alike; focus goes back to the name once the list is interactive again
            requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-lihat="${id}"]`)?.focus())
        }
    }, [id, loading])

    const leave = async () => {
        // close events arrive late: skip the one from hiding, and one whose dialog already reopened (Activity or Strict Mode showing it again)
        if (hidden.current || ref.current?.open) return
        // let the slide-out finish before the navigation unmounts the drawer
        await Promise.allSettled(ref.current?.getAnimations().map((a) => a.finished) ?? [])
        if (openedHere) {
            openedHere = false
            router.back()
        } else router.replace(withLihat(null), { scroll: false }) // opened from a shared link or a refresh
    }

    return (
        <dialog ref={ref} aria-labelledby={labelledBy} onClose={leave}
            onCancel={loading ? (e) => e.preventDefault() : undefined}
            // a click on the backdrop lands on the dialog itself, not on its content
            onClick={(e) => { if (!loading && e.target === e.currentTarget) e.currentTarget.close() }}
            // starting: (@starting-style) slides in on open; not-open: slides out on close, and transition-discrete keeps
            // the closing dialog shown (display, overlay) until it has finished
            className={`m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-white p-0 text-slate-900 backdrop:bg-black/40 sm:max-w-md sm:border-l sm:border-slate-200
                transition-[translate,overlay,display] transition-discrete duration-300 ease-out not-open:translate-x-full
                backdrop:transition-[background-color] backdrop:duration-300 not-open:backdrop:bg-black/0
                ${instant ? '' : 'starting:translate-x-full starting:backdrop:bg-black/0'}
                motion-reduce:transition-none motion-reduce:backdrop:transition-none`}>
            {children}
        </dialog>
    )
}
