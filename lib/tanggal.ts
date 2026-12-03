// Date range filters (?lahir=, ?dibuat=): "YYYY-MM-DD..YYYY-MM-DD". Either end may be empty
// ("2020-01-01.." = from then on), but not both. Dates are calendar days in Asia/Jakarta.
export type Rentang = { dari?: string; sampai?: string }

// A real calendar day: "2026-02-30" parses in JS as 2 March, so the round trip must give the same string back
const hari = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v)

export function parseRentang(v?: string): Rentang | undefined {
    const m = /^([^.]*)\.\.([^.]*)$/.exec(v ?? '')
    if (!m) return undefined
    const [, dari, sampai] = m
    if ((!dari && !sampai) || (dari && !hari(dari)) || (sampai && !hari(sampai))) return undefined
    // typed the wrong way round: swap instead of showing nothing
    return dari && sampai && sampai < dari ? { dari: sampai, sampai: dari } : { dari: dari || undefined, sampai: sampai || undefined }
}

export const rentangParam = (r: Rentang) => `${r.dari ?? ''}..${r.sampai ?? ''}`

// Start of a day in Jakarta, as a timestamp for timestamptz columns
export const awalHari = (d: string) => `${d}T00:00:00+07:00`

// The day after, for an exclusive upper bound on a timestamptz column
export function hariBerikutnya(d: string) {
    const t = new Date(`${d}T00:00:00Z`)
    t.setUTCDate(t.getUTCDate() + 1)
    return t.toISOString().slice(0, 10)
}

// shortcut: self-check runs on import in dev only; move to a test runner if the project gets one
if (process.env.NODE_ENV === 'development') {
    const eq = (a: unknown, b: unknown) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`lib/tanggal: ${JSON.stringify(a)} != ${JSON.stringify(b)}`) }
    eq(parseRentang('2020-01-01..2020-12-31'), { dari: '2020-01-01', sampai: '2020-12-31' })
    eq(parseRentang('2020-12-31..2020-01-01'), { dari: '2020-01-01', sampai: '2020-12-31' })
    eq(parseRentang('2020-01-01..'), { dari: '2020-01-01' })
    eq(parseRentang('..'), undefined)
    eq(parseRentang('2026-02-30..'), undefined)
    eq(parseRentang('x'), undefined)
    eq(hariBerikutnya('2024-02-28'), '2024-02-29')
    eq(hariBerikutnya('2026-12-31'), '2027-01-01')
}
