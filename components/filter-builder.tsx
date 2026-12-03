'use client'

import { useId, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { DateRange, rentangLabel } from '@/components/date-range'
import { parseUmur, UMUR_MAX, umurLabel } from '@/lib/umur'

type Option = { value: string; label: string; count: number }
// options: a checklist; otherwise kind picks the age slider or the date range picker
export type FilterField = { key: string; label: string; options?: Option[]; kind?: 'umur' | 'tanggal' }
type Row = { key: string; values: string[] }

const chevron = (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500">
        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
)
const segment = 'relative flex min-w-0 flex-1 sm:flex-none'
const segmentControl = 'min-h-9 w-full min-w-0 appearance-none bg-transparent pl-3.5 pr-8 text-left font-medium hover:bg-slate-50 focus-visible:-outline-offset-2'

// Filter pills that sit inside the toolbar <form>. Each pill's chosen values are hidden inputs,
// and applying or removing a filter submits the form (GET), so the URL stays the source of truth.
export function FilterBuilder({ fields, active }: { fields: FilterField[]; active: Row[] }) {
    const [open, setOpen] = useState(active.length > 0)
    const [rows, setRows] = useState(active)
    const id = useId()
    const popoverId = (key: string) => `${id}-${key}`
    const field = (key: string) => fields.find((f) => f.key === key)!
    const unused = fields.filter((f) => !rows.some((r) => r.key === f.key))

    // flushSync: the DOM must hold the new rows before the form reads its fields.
    // The form is looked up first, because a removed pill's button is gone after the flush.
    function update(next: Row[], submitFrom?: HTMLElement) {
        const form = submitFrom?.closest('form')
        flushSync(() => setRows(next))
        form?.requestSubmit()
    }

    // A new or re-keyed pill opens its value picker straight away. Clicking the pill's own value button,
    // not showPopover(), so the popover is anchored under it instead of the top-left corner.
    const pick = (key: string) => document.querySelector<HTMLButtonElement>(`[popovertarget="${CSS.escape(popoverId(key))}"]`)?.click()

    const text = (r: Row) => {
        const f = field(r.key)
        if (!r.values.length) return 'Pilih…'
        if (f.kind === 'tanggal') return rentangLabel(r.values[0])
        if (!f.options) { const u = parseUmur(r.values[0]); return u ? umurLabel(u) : 'Pilih…' }
        return r.values.map((v) => f.options!.find((o) => o.value === v)?.label ?? v).join(', ')
    }

    return (
        <>
            <button type="button" aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => setOpen(!open)}
                className={`inline-flex min-h-9 items-center gap-2 rounded-full border pl-3 pr-2.5 font-medium ${active.length
                    ? 'border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100'
                    : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                    <path d="M2.5 4h11M4.5 8h7M6.5 12h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Filter
                {active.length > 0 && (
                    <span className="grid min-w-5 place-items-center rounded-full bg-teal-100 px-1.5 text-xs tabular-nums text-teal-900">
                        {active.length}<span className="sr-only"> aktif</span>
                    </span>
                )}
            </button>

            <div id={`${id}-panel`} hidden={!open} className="order-last basis-full">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
                    {rows.length === 0 && <p className="text-slate-600">Belum ada filter. Semua data ditampilkan.</p>}
                    {rows.map((r) => {
                        const f = field(r.key)
                        return (
                            <div key={r.key} className="contents">
                                {r.values.map((v) => <input key={v} type="hidden" name={r.key} value={v} />)}
                                <div className="flex min-w-0 max-w-full items-stretch divide-x divide-slate-200 overflow-hidden rounded-full border border-slate-200 bg-white">
                                    <span className={segment}>
                                        <select aria-label="Kolom" value={r.key} className={`${segmentControl} text-slate-600`}
                                            // no submit: the pill waits for a value; the old filter drops out on the next submit
                                            onChange={(e) => { const key = e.target.value; update(rows.map((x) => (x === r ? { key, values: [] } : x))); pick(key) }}>
                                            {[f, ...unused].map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                                        </select>
                                        {chevron}
                                    </span>
                                    <span className={segment}>
                                        <button type="button" popoverTarget={popoverId(r.key)} aria-label={`${f.label}: ${text(r)}`}
                                            className={`${segmentControl} truncate sm:max-w-60 ${r.values.length ? '' : 'text-slate-500'}`}>
                                            {text(r)}
                                        </button>
                                        {chevron}
                                    </span>
                                    <button type="button" aria-label={`Hapus filter ${f.label}`}
                                        onClick={(e) => update(rows.filter((x) => x !== r), r.values.length ? e.currentTarget : undefined)}
                                        className="grid w-9 shrink-0 place-items-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:-outline-offset-2">
                                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
                                            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                        </svg>
                                    </button>
                                </div>
                                <Picker id={popoverId(r.key)} label={f.label} values={r.values} wide={f.kind === 'tanggal'}
                                    onApply={(values, from) => update(rows.map((x) => (x === r ? { ...x, values } : x)), from)}>
                                    {(draft, setDraft) => f.options
                                        ? <Checklist options={f.options} draft={draft} setDraft={setDraft} />
                                        : f.kind === 'tanggal'
                                            ? <DateRange draft={draft} setDraft={setDraft} />
                                            : <AgeRange draft={draft} setDraft={setDraft} />}
                                </Picker>
                            </div>
                        )
                    })}
                    {unused.length > 0 && (
                        <button type="button" onClick={() => { const key = unused[0].key; update([...rows, { key, values: [] }]); pick(key) }}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-3.5 font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900">
                            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                                <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                            Tambah filter
                        </button>
                    )}
                </div>
            </div>
        </>
    )
}

// Native popover anchored under its pill (like the Cetak menu). Changes stay a draft until Terapkan;
// closing it any other way (Escape, a click outside) throws the draft away.
function Picker({ id, label, values, wide, onApply, children }: {
    id: string
    label: string
    values: string[]
    wide?: boolean
    onApply: (values: string[], from: HTMLElement) => void
    children: (draft: string[], setDraft: (v: string[]) => void) => ReactNode
}) {
    const [draft, setDraft] = useState(values)
    return (
        <div id={id} popover="auto" onToggle={(e) => { if (e.newState === 'open') setDraft(values) }}
            className={`inset-auto m-0 my-1 ${wide ? 'w-max' : 'w-72'} max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 bg-white p-1.5 text-sm text-slate-900 [position-area:bottom_span-right] [position-try-fallbacks:flip-block]`}>
            <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-slate-500">{label}</p>
            {children(draft, setDraft)}
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-slate-100 px-1 pt-1.5">
                <button type="button" onClick={() => setDraft([])}
                    className="min-h-8 rounded-md px-2 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                    Kosongkan
                </button>
                <button type="button" onClick={(e) => onApply(draft, e.currentTarget)}
                    className="min-h-8 rounded-md bg-accent px-3 font-medium text-white hover:bg-accent-hover">
                    Terapkan
                </button>
            </div>
        </div>
    )
}

function Checklist({ options, draft, setDraft }: { options: Option[]; draft: string[]; setDraft: (v: string[]) => void }) {
    return (
        <ul className="max-h-72 overflow-y-auto">
            {options.map((o) => (
                <li key={o.value}>
                    <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 hover:bg-slate-50">
                        <input type="checkbox" checked={draft.includes(o.value)} className="size-4 shrink-0 accent-teal-700"
                            onChange={(e) => setDraft(e.target.checked ? [...draft, o.value] : draft.filter((v) => v !== o.value))} />
                        <span className={`min-w-0 flex-1 truncate ${o.value === '-' ? 'text-slate-600' : ''}`}>{o.label}</span>
                        <span className="tabular-nums text-slate-500">{o.count}</span>
                    </label>
                </li>
            ))}
        </ul>
    )
}

const thumb = 'pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent focus-visible:outline-none ' +
    '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-teal-700 [&::-webkit-slider-thumb]:bg-white ' +
    '[&:focus-visible::-webkit-slider-thumb]:outline-2 [&:focus-visible::-webkit-slider-thumb]:outline-offset-2 [&:focus-visible::-webkit-slider-thumb]:outline-teal-700 ' +
    '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-teal-700 [&::-moz-range-thumb]:bg-white'

// Two range inputs on one track. The top end means "UMUR_MAX or older", so it saves as "min+".
// The draft is [] (no filter) when the whole range is chosen.
function AgeRange({ draft, setDraft }: { draft: string[]; setDraft: (v: string[]) => void }) {
    const parsed = parseUmur(draft[0])
    const r = parsed && parsed !== '-' ? parsed : { min: 0, max: undefined }
    const min = Math.min(r.min, UMUR_MAX), max = Math.min(r.max ?? UMUR_MAX, UMUR_MAX)
    const set = (lo: number, hi: number) =>
        setDraft(lo === 0 && hi === UMUR_MAX ? [] : [hi === UMUR_MAX ? `${lo}+` : `${lo}-${hi}`])
    // a 20px thumb sits half a thumb in from each end, so the fill is offset to meet its centre
    const at = (v: number) => `calc(${(v / UMUR_MAX) * 100}% + ${10 - (v / UMUR_MAX) * 20}px)`
    return (
        <div className="px-2.5 pb-2">
            <p className="font-medium tabular-nums" aria-live="polite">
                {min}–{max === UMUR_MAX ? `${UMUR_MAX}+` : max} tahun
                {parsed === '-' && <span className="ml-1 font-normal text-slate-500">(sekarang: tanggal lahir belum diisi)</span>}
            </p>
            <div className="relative mt-3 h-5">
                <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-200" />
                <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-teal-700" style={{ left: at(min), right: `calc(100% - ${at(max)})` }} />
                <input type="range" min={0} max={UMUR_MAX} value={min} aria-label="Umur minimal" className={thumb}
                    // when both thumbs meet at the top, the lower one must be on top or it can't be dragged back
                    style={{ zIndex: min > UMUR_MAX / 2 ? 2 : 1 }}
                    onChange={(e) => set(Math.min(+e.target.value, max), max)} />
                <input type="range" min={0} max={UMUR_MAX} value={max} aria-label="Umur maksimal" className={thumb}
                    onChange={(e) => set(min, Math.max(+e.target.value, min))} />
            </div>
            <div className="mt-1 flex justify-between text-xs tabular-nums text-slate-500"><span>0</span><span>{UMUR_MAX}+</span></div>
        </div>
    )
}
