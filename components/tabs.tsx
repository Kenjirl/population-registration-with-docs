'use client'

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

// ARIA tabs pattern: one tab in the Tab order, arrow keys / Home / End move between tabs
export function Tabs({ label, tabs }: { label: string; tabs: { label: string; panel: ReactNode }[] }) {
    const [active, setActive] = useState(0)
    const id = useId()
    const refs = useRef<(HTMLButtonElement | null)[]>([])

    function onKeyDown(e: KeyboardEvent) {
        const next: number | undefined = ({ ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key]
        if (next === undefined) return
        e.preventDefault()
        const i = (next + tabs.length) % tabs.length
        setActive(i)
        refs.current[i]?.focus()
    }

    return (
        <>
            <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-slate-200">
                {tabs.map((t, i) => (
                    <button key={t.label} ref={(el) => { refs.current[i] = el }} type="button" role="tab"
                        id={`${id}-tab-${i}`} aria-controls={`${id}-panel-${i}`} aria-selected={i === active} tabIndex={i === active ? 0 : -1}
                        onClick={() => setActive(i)}
                        className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-sm font-medium ${i === active ? 'border-accent text-slate-900' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
                        {t.label}
                    </button>
                ))}
            </div>
            {tabs.map((t, i) => (
                <div key={t.label} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} hidden={i !== active} className="pt-4">
                    {t.panel}
                </div>
            ))}
        </>
    )
}
