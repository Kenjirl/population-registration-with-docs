'use client'

import { useState } from 'react'
import { formatTanggal } from '@/components/ui'
import { parseRentang, rentangParam, type Rentang } from '@/lib/tanggal'

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const HARI = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg']

// Calendar maths in UTC, so the browser's time zone can never shift a day. Overflow rolls over (month 12 = next January).
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)
const hariIni = () => { const n = new Date(); return iso(n.getFullYear(), n.getMonth(), n.getDate()) }
const geser = (d: string, hari: number, bulan = 0) => iso(+d.slice(0, 4), +d.slice(5, 7) - 1 + bulan, +d.slice(8) + hari)
// A month as one number (year * 12 + month), so moving back and forth is +1 / -1
const bulanDari = (d: string) => +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1

const PRESET: [string, (t: string) => string][] = [
    ['Hari ini', (t) => t],
    ['7 hari terakhir', (t) => geser(t, -6)],
    ['30 hari terakhir', (t) => geser(t, -29)],
    ['3 bulan terakhir', (t) => geser(t, 1, -3)],
    ['6 bulan terakhir', (t) => geser(t, 1, -6)],
    ['12 bulan terakhir', (t) => geser(t, 1, -12)],
]

export function rentangLabel(v?: string) {
    const r = parseRentang(v)
    if (!r) return 'Pilih…'
    if (r.dari && r.sampai) return r.dari === r.sampai ? formatTanggal(r.dari) : `${formatTanggal(r.dari)} – ${formatTanggal(r.sampai)}`
    return r.dari ? `Sejak ${formatTanggal(r.dari)}` : `Sampai ${formatTanggal(r.sampai!)}`
}

// Presets, two typed date inputs, and a two-month calendar (one on phones), all editing the same draft.
// The draft is [] (no filter) or one "dari..sampai" value.
export function DateRange({ draft, setDraft }: { draft: string[]; setDraft: (v: string[]) => void }) {
    const r: Rentang = parseRentang(draft[0]) ?? {}
    const today = hariIni()
    // the left month: the start of the range, else last month so this month sits on the right
    const [view, setView] = useState(() => r.dari ? bulanDari(r.dari) : bulanDari(today) - 1)
    const set = (n: Rentang) => setDraft(n.dari || n.sampai ? [rentangParam(n)] : [])
    const show = (d: string) => setView(bulanDari(d))

    // A click starts a new range, unless a start is waiting for its end and the day is on or after it
    function pilih(d: string) {
        if (r.dari && !r.sampai && d >= r.dari) set({ dari: r.dari, sampai: d })
        else set({ dari: d })
    }

    const tahun = Math.floor(view / 12)
    const tahunList = Array.from({ length: Math.max(+today.slice(0, 4) + 1, tahun) - Math.min(1900, tahun) + 1 }, (_, i) => Math.min(1900, tahun) + i).reverse()
    const field = 'block min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 tabular-nums focus-visible:border-accent focus-visible:outline-offset-0'
    const navButton = 'grid size-9 shrink-0 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    const select = 'min-h-9 rounded-md border border-slate-200 bg-white px-2 font-medium hover:border-slate-300'

    return (
        <div className="flex flex-col sm:flex-row">
            <ul className="flex flex-wrap gap-1 border-b border-slate-100 pb-1.5 sm:w-40 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-r sm:pb-0 sm:pr-1.5">
                {PRESET.map(([label, dari]) => {
                    const p = { dari: dari(today), sampai: today }
                    const on = r.dari === p.dari && r.sampai === p.sampai
                    return (
                        <li key={label}>
                            <button type="button" aria-pressed={on} onClick={() => { set(p); show(geser(today, 0, -1)) }}
                                className={`min-h-9 w-full whitespace-nowrap rounded-md px-2.5 text-left ${on ? 'bg-teal-50 font-medium text-teal-900' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'}`}>
                                {label}
                            </button>
                        </li>
                    )
                })}
            </ul>

            <div className="min-w-0 px-1 pt-2 sm:pl-2.5 sm:pt-0">
                <div className="grid grid-cols-2 gap-2">
                    {/* typing a start after the end (or an end before the start) drops the other end instead of flipping them */}
                    <label className="text-xs font-medium text-slate-600">Dari
                        <input type="date" value={r.dari ?? ''} className={`${field} mt-1 text-sm font-normal text-slate-900`}
                            onChange={(e) => { const d = e.target.value || undefined; set({ dari: d, sampai: d && r.sampai && r.sampai < d ? undefined : r.sampai }); if (d) show(d) }} />
                    </label>
                    <label className="text-xs font-medium text-slate-600">Sampai
                        <input type="date" value={r.sampai ?? ''} className={`${field} mt-1 text-sm font-normal text-slate-900`}
                            onChange={(e) => { const d = e.target.value || undefined; set({ dari: d && r.dari && r.dari > d ? undefined : r.dari, sampai: d }) }} />
                    </label>
                </div>

                <div className="mt-3 flex items-center gap-1">
                    <button type="button" aria-label="Bulan sebelumnya" onClick={() => setView(view - 1)} className={navButton}>
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4"><path d="M10 4L6 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                    <select aria-label="Bulan" value={view % 12} onChange={(e) => setView(tahun * 12 + +e.target.value)} className={select}>
                        {BULAN.map((b, i) => <option key={b} value={i}>{b}</option>)}
                    </select>
                    <select aria-label="Tahun" value={tahun} onChange={(e) => setView(+e.target.value * 12 + (view % 12))} className={`${select} tabular-nums`}>
                        {tahunList.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <button type="button" aria-label="Bulan berikutnya" onClick={() => setView(view + 1)} className={`${navButton} ml-auto`}>
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                </div>

                <div className="mt-2 flex gap-5">
                    <Month bulan={view} r={r} today={today} onPick={pilih} />
                    <div className="hidden sm:block"><Month bulan={view + 1} r={r} today={today} onPick={pilih} /></div>
                </div>
            </div>
        </div>
    )
}

function Month({ bulan, r, today, onPick }: { bulan: number; r: Rentang; today: string; onPick: (d: string) => void }) {
    const y = Math.floor(bulan / 12), m = bulan % 12
    const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
    const blank = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7 // Monday first
    const title = `${BULAN[m]} ${y}`
    return (
        <div role="group" aria-label={title}>
            <p className="pb-1 text-center text-xs font-medium text-slate-600">{title}</p>
            <div className="grid grid-cols-7 text-center text-[13px]">
                {HARI.map((h) => <span key={h} aria-hidden="true" className="py-1 text-xs text-slate-500">{h}</span>)}
                {Array.from({ length: blank }, (_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                    const d = iso(y, m, i + 1)
                    const end = d === r.dari || d === r.sampai
                    const inside = r.dari && r.sampai && d > r.dari && d < r.sampai
                    return (
                        <button key={d} type="button" aria-pressed={end} aria-label={formatTanggal(d)} onClick={() => onPick(d)}
                            className={`grid size-10 place-items-center tabular-nums focus-visible:-outline-offset-2 sm:size-9 ${end
                                ? 'rounded-md bg-accent font-semibold text-white'
                                : inside ? 'bg-teal-50 text-teal-900 hover:bg-teal-100'
                                    : 'rounded-md hover:bg-slate-100'} ${d === today && !end ? 'font-semibold text-teal-800 underline underline-offset-4' : ''}`}>
                            {i + 1}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
