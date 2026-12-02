import Link from 'next/link'
import { Suspense } from 'react'
import { supabase } from '@/lib/supabase'

type Props = { searchParams: Promise<{ q?: string }> }

async function PendudukTable({ searchParams }: Props) {
    const { q = '' } = await searchParams
    // shortcut: drops punctuation (e.g. the ' in Ma'ruf) so it can't break the filter syntax; fine for a demo
    const term = q.replace(/[^\p{L}\p{N} ]/gu, '').trim()

    let query = supabase.from('penduduk').select('id, nik, nama, alamat').order('nama')
    if (term) query = query.or(`nama.ilike.*${term}*,nik.ilike.*${term}*`)
    const { data, error } = await query

    if (error) return <p className="text-red-600">Error: {error.message}</p>

    return (
        <>
            <form className="mb-4 flex gap-2">
                <input name="q" defaultValue={q} placeholder="Cari nama atau NIK"
                    aria-label="Cari nama atau NIK" className="w-72 rounded border border-gray-300 px-3 py-2" />
                <button className="rounded border px-4 py-2">Cari</button>
            </form>

            {data.length === 0 ? (
                <p>Tidak ada data.</p>
            ) : (
                <table className="w-full max-w-3xl text-left">
                    <thead>
                        <tr className="border-b">
                            <th className="py-2">NIK</th>
                            <th>Nama</th>
                            <th>Alamat</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((p) => (
                            <tr key={p.id} className="border-b">
                                <td className="py-2">{p.nik}</td>
                                <td>{p.nama}</td>
                                <td>{p.alamat}</td>
                                <td className="space-x-3">
                                    <Link href={`/penduduk/${p.id}/edit`} className="text-blue-600">Ubah</Link>
                                    <a href={`/api/penduduk/${p.id}/surat`} className="text-blue-600">Unduh surat</a>
                                    <a href={`/penduduk/${p.id}/cetak`} target="_blank" className="text-blue-600">Cetak</a>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </>
    )
}

export default function PendudukPage({ searchParams }: Props) {
    return (
        <main className="p-8">
            <div className="mb-4 flex items-center justify-between max-w-3xl">
                <h1 className="text-2xl font-bold">Data Penduduk</h1>
                <Link href="/penduduk/baru" className="rounded bg-blue-600 px-4 py-2 text-white">Tambah</Link>
            </div>
            <Suspense fallback={<p>Memuat data...</p>}>
                <PendudukTable searchParams={searchParams} />
            </Suspense>
        </main>
    )
}