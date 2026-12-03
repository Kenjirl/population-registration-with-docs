// Age groups shared by the landing-page chart and the /penduduk?umur= filter, so a bar's count matches its list
export const UMUR = { '0-17': '0–17 tahun', '18-59': '18–59 tahun', '60+': '60+ tahun' } as const
export type Umur = keyof typeof UMUR

// Full years between two YYYY-MM-DD dates
export function umur(lahir: string, hariIni: string) {
    return +hariIni.slice(0, 4) - +lahir.slice(0, 4) - (hariIni.slice(5) < lahir.slice(5) ? 1 : 0)
}

export function kelompokUmur(lahir: string, hariIni: string): Umur {
    const u = umur(lahir, hariIni)
    return u < 18 ? '0-17' : u < 60 ? '18-59' : '60+'
}

// Latest birth date of someone who is at least `tahun` years old on hariIni
export function lahirPalingLambat(hariIni: string, tahun: number) {
    const y = +hariIni.slice(0, 4) - tahun
    const md = hariIni.slice(5)
    // 29 Feb doesn't exist in a non-leap year; the 28th is then the last day that counts
    const kabisat = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
    return `${String(y).padStart(4, '0')}-${md === '02-29' && !kabisat ? '02-28' : md}`
}

// Age range filter (?umur=): "18-59", "60+" (no upper limit), or "-" (birth date not filled in).
// The chart's links (0-17, 18-59, 60+) are ranges in this same format.
export const UMUR_MAX = 100 // the slider's top end, meaning "100 or older"
export type RentangUmur = { min: number; max?: number }

export function parseUmur(v?: string): RentangUmur | '-' | undefined {
    if (v === '-') return '-'
    const m = /^(\d{1,3})(?:-(\d{1,3})|\+)$/.exec(v ?? '')
    if (!m) return undefined
    const min = +m[1], max = m[2] === undefined ? undefined : +m[2]
    return max !== undefined && max < min ? undefined : { min, max }
}

export function umurLabel(r: RentangUmur | '-') {
    if (r === '-') return 'Belum diisi'
    return r.max === undefined ? `${r.min}+ tahun` : `${r.min}–${r.max} tahun`
}
