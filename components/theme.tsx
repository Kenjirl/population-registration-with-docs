'use client'

import { useServerInsertedHTML } from 'next/navigation'
import { useRef } from 'react'
import { button } from '@/components/ui'

// Sets data-theme before the first paint (saved choice, else the system setting), so dark never flashes light.
// useServerInsertedHTML instead of a <script> in the layout: React warns about script tags it renders itself.
export function ThemeScript() {
    const sent = useRef(false)
    useServerInsertedHTML(() => {
        if (sent.current) return null
        sent.current = true
        return <script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.dataset.theme=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){}` }} />
    })
    return null
}

// Flips the theme the inline script in app/layout.tsx set, and remembers it. No state: CSS shows the icon and label for the current theme.
export function ThemeButton() {
    function toggle() {
        const root = document.documentElement
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
        root.dataset.theme = next
        try { localStorage.setItem('theme', next) } catch { } // private mode: the switch still works for this page
    }
    return (
        <button type="button" onClick={toggle} className={`${button()} size-11 shrink-0 px-0`}>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 in-data-[theme=dark]:hidden">
                <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="hidden size-4 in-data-[theme=dark]:block">
                <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="sr-only in-data-[theme=dark]:hidden">Mode gelap</span>
            <span className="sr-only hidden in-data-[theme=dark]:inline">Mode terang</span>
        </button>
    )
}
