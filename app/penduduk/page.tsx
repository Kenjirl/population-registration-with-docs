import { Suspense } from 'react'
import { supabase } from '@/lib/supabase'

async function PendudukList() {
    const { data, error } = await supabase
        .from('penduduk')
        .select('nik, nama')
        .order('nama')

    if (error) return <p className="text-red-600">Error: {error.message}</p>

    return (
        <ul className="space-y-1">
            {data.map((p) => (
                <li key={p.nik}>
                    {p.nik} — {p.nama}
                </li>
            ))}
        </ul>
    )
}

export default function PendudukPage() {
    return (
        <main className="p-8">
            <h1 className="text-2xl font-bold mb-4">Data Penduduk</h1>
            <Suspense fallback={<p>Memuat data...</p>}>
                <PendudukList />
            </Suspense>
        </main>
    )
}