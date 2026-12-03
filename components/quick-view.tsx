'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLayoutEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode } from 'react'

// True when this tab opened the drawer with a click, so closing can step Back instead of adding a history entry
let openedHere = false

const withLihat = (id: string | null) => {
    const params = new URLSearchParams(location.search)
    if (id) params.set('lihat', id)
    else params.delete('lihat')
    return params.size ? `${location.pathname}?${params}` : location.pathname
}

// The name link: its href (the edit page) is the no-JS fallback; with JS a plain click opens the drawer instead
export function QuickViewLink({ id, ...props }: ComponentProps<typeof Link> & { id: string }) {
    const router = useRouter()
    const open = (e: MouseEvent<HTMLAnchorElement>) => {
        // new tab, new window, etc. keep the normal link
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        openedHere = true
        router.push(withLihat(id), { scroll: false })
    }
    return <Link {...props} data-lihat={id} onClick={open} />
}

// Native modal <dialog>: the browser traps focus, makes the page inert, and closes on Escape
export function QuickViewDrawer({ id, labelledBy, children }: { id: string; labelledBy: string; children: ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null)
    const hidden = useRef(false)
    const router = useRouter()

    useLayoutEffect(() => {
        const dialog = ref.current
        hidden.current = false
        if (dialog && !dialog.open) dialog.showModal()
        return () => {
            // Next keeps a left page mounted but hidden (cacheComponents' <Activity>): an open modal would leave
            // the next page inert, so close it here; hidden stops onClose from navigating back
            hidden.current = true
            dialog?.close()
            // Runs on ×, Escape and Back alike; focus goes back to the name once the list is interactive again
            requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-lihat="${id}"]`)?.focus())
        }
    }, [id])

    const leave = () => {
        // close events arrive late: skip the one from hiding, and one whose dialog already reopened (Activity or Strict Mode showing it again)
        if (hidden.current || ref.current?.open) return
        if (openedHere) {
            openedHere = false
            router.back()
        } else router.replace(withLihat(null), { scroll: false }) // opened from a shared link or a refresh
    }

    return (
        <dialog ref={ref} aria-labelledby={labelledBy} onClose={leave}
            // a click on the backdrop lands on the dialog itself, not on its content
            onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
            className="m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-white p-0 text-slate-900 backdrop:bg-black/40 sm:max-w-md sm:border-l sm:border-slate-200">
            {children}
        </dialog>
    )
}
