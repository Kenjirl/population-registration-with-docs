import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { button, Card, Page } from '@/components/ui'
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

export default function Home() {
    return (
        <Page>
            <section className="max-w-2xl py-4 sm:py-8">
                <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                    Sistem Informasi Kependudukan Desa
                </h1>
                <p className="mt-3 text-lg leading-relaxed text-slate-700">
                    Catat data penduduk, cari berdasarkan nama atau NIK, lalu unduh atau cetak surat keterangan langsung dari data yang tersimpan.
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
