import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { button, Card, Page } from '@/components/ui'
import { connection } from 'next/server'
import { supabase } from '@/lib/supabase'

function count(gender?: 'L' | 'P') {
    const q = supabase.from('penduduk').select('*', { count: 'exact', head: true })
    return gender ? q.eq('jenis_kelamin', gender) : q
}

function Stat({ label, value, big }: { label: string; value: ReactNode; big?: boolean }) {
    return (
        <Card className={`px-5 py-4 ${big ? 'col-span-2 sm:col-span-1' : ''}`}>
            <p className="text-sm text-slate-600">{label}</p>
            <p className={`mt-1 font-semibold tabular-nums ${big ? 'text-4xl' : 'text-3xl'}`}>{value}</p>
        </Card>
    )
}

async function Stats() {
    const [total, l, p] = await Promise.all([count(), count('L'), count('P')])
    const error = total.error ?? l.error ?? p.error
    if (error) {
        return (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800">
                Jumlah penduduk tidak bisa dimuat: {error.message}. Muat ulang halaman ini.
            </p>
        )
    }

    const none = (total.count ?? 0) - (l.count ?? 0) - (p.count ?? 0)
    return (
        <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-[2fr_1fr_1fr]">
                <Stat big label="Total penduduk" value={total.count ?? 0} />
                <Stat label="Laki-laki" value={l.count ?? 0} />
                <Stat label="Perempuan" value={p.count ?? 0} />
            </div>
            {none > 0 && <p className="mt-2 text-sm text-slate-600">{none} data belum diisi jenis kelaminnya.</p>}
        </>
    )
}

function StatsSkeleton() {
    return (
        <div aria-busy="true" aria-label="Memuat jumlah penduduk" className="grid grid-cols-2 gap-4 sm:grid-cols-[2fr_1fr_1fr]">
            {[0, 1, 2].map((i) => (
                <Card key={i} className={`px-5 py-4 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}>
                    <div className="h-4 w-24 rounded bg-slate-200" />
                    <div className="mt-3 h-8 w-16 rounded bg-slate-200" />
                </Card>
            ))}
        </div>
    )
}

type Bar = { label: string; value: number; empty?: boolean }

function BarChart({ id, title, bars, total }: { id: string; title: string; bars: Bar[]; total: number }) {
    const max = Math.max(1, ...bars.map((b) => b.value))
    const top = bars.filter((b) => !b.empty).reduce<Bar | undefined>((a, b) => (!a || b.value > a.value ? b : a), undefined)
    return (
        <Card className="p-5">
            <h3 id={id} className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">
                {top ? `Terbanyak: ${top.label}, ${top.value} dari ${total} orang.` : 'Belum ada data.'}
            </p>
            <dl aria-labelledby={id} className="mt-4 grid grid-cols-[7rem_1fr] items-center gap-x-3 gap-y-2 text-sm">
                {bars.map((b) => (
                    <div key={b.label} className="contents">
                        <dt className={`truncate ${b.empty ? 'text-slate-600' : ''}`}>{b.label}</dt>
                        <dd className="flex items-center gap-3">
                            <span aria-hidden="true" className="h-4 flex-1">
                                <span className={`block h-full rounded-sm ${b.empty ? 'bg-slate-400' : 'bg-accent'}`} style={{ width: `${(b.value / max) * 100}%` }} />
                            </span>
                            <span className="w-8 text-right tabular-nums">{b.value}</span>
                        </dd>
                    </div>
                ))}
            </dl>
        </Card>
    )
}

const BELUM = 'Belum diisi'

// Full years between two YYYY-MM-DD dates
function umur(lahir: string, hariIni: string) {
    return +hariIni.slice(0, 4) - +lahir.slice(0, 4) - (hariIni.slice(5) < lahir.slice(5) ? 1 : 0)
}

async function Charts() {
    // shortcut: counts in JS over at most 1000 rows (Supabase default limit); move to a SQL view if the data grows
    const { data, error } = await supabase.from('penduduk').select('agama, tanggal_lahir')
    if (error) {
        return (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800">
                Grafik tidak bisa dimuat: {error.message}. Muat ulang halaman ini.
            </p>
        )
    }
    await connection()
    const hariIni = new Date().toISOString().slice(0, 10)

    const agama = new Map<string, number>()
    const umurGrup = { '0–17 tahun': 0, '18–59 tahun': 0, '60+ tahun': 0, [BELUM]: 0 }
    for (const r of data) {
        const a = r.agama?.trim() || BELUM
        agama.set(a, (agama.get(a) ?? 0) + 1)
        if (!r.tanggal_lahir) umurGrup[BELUM]++
        else {
            const u = umur(r.tanggal_lahir, hariIni)
            umurGrup[u < 18 ? '0–17 tahun' : u < 60 ? '18–59 tahun' : '60+ tahun']++
        }
    }

    const agamaBars = [...agama]
        .map(([label, value]) => ({ label, value, empty: label === BELUM }))
        .sort((a, b) => Number(a.empty) - Number(b.empty) || b.value - a.value)
    const umurBars = Object.entries(umurGrup)
        .filter(([label, value]) => label !== BELUM || value > 0)
        .map(([label, value]) => ({ label, value, empty: label === BELUM }))

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <BarChart id="grafik-agama" title="Menurut agama" bars={agamaBars} total={data.length} />
            <BarChart id="grafik-umur" title="Menurut kelompok umur" bars={umurBars} total={data.length} />
        </div>
    )
}

function ChartsSkeleton() {
    return (
        <div aria-busy="true" aria-label="Memuat grafik penduduk" className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
                <Card key={i} className="p-5">
                    <div className="h-5 w-40 rounded bg-slate-200" />
                    <div className="mt-2 h-4 w-56 rounded bg-slate-200" />
                    {[100, 60, 35].map((w) => (
                        <div key={w} className="mt-3 h-4 rounded bg-slate-200" style={{ width: `${w}%` }} />
                    ))}
                </Card>
            ))}
        </div>
    )
}

export default function Home() {
    return (
        <Page>
            <section className="max-w-2xl py-4 sm:py-8">
                <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                    Sistem Informasi Kependudukan Desa
                </h1>
                <p className="mt-3 text-lg leading-relaxed text-slate-700">
                    Catat data penduduk, cari berdasarkan nama atau NIK, lalu cetak surat keterangan langsung dari data yang tersimpan.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/penduduk" className={button('primary')}>Lihat data penduduk</Link>
                    <Link href="/penduduk/baru" className={button()}>Tambah penduduk</Link>
                </div>
            </section>

            <section aria-labelledby="ringkasan" className="mt-6">
                <h2 id="ringkasan" className="mb-3 text-lg font-semibold">Ringkasan penduduk</h2>
                <Suspense fallback={<StatsSkeleton />}>
                    <Stats />
                </Suspense>
                <div className="mt-4">
                    <Suspense fallback={<ChartsSkeleton />}>
                        <Charts />
                    </Suspense>
                </div>
            </section>

            <section aria-labelledby="tentang" className="mt-10 max-w-2xl border-t border-slate-200 pt-6">
                <h2 id="tentang" className="text-lg font-semibold">Tentang sistem ini</h2>
                <p className="mt-2 leading-relaxed text-slate-700">
                    SIKEP adalah proyek belajar. Desa dan semua data di dalamnya fiktif. Jangan masukkan data penduduk asli.
                </p>
            </section>
        </Page>
    )
}
