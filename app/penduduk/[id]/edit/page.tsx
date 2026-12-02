import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import { deletePenduduk, savePenduduk, type Penduduk } from '../../actions'
import { DeleteButton, PendudukForm } from '../../form'

type Props = { params: Promise<{ id: string }> }

async function EditForm({ params }: Props) {
    const { id } = await params
    const { data } = await supabase.from('penduduk').select('*').eq('id', id).maybeSingle<Penduduk>()
    if (!data) notFound()

    return (
        <>
            <PendudukForm action={savePenduduk.bind(null, id)} penduduk={data} />
            <div className="mt-8 border-t pt-4 max-w-lg">
                <DeleteButton action={deletePenduduk.bind(null, id)} />
            </div>
        </>
    )
}

export default function EditPage({ params }: Props) {
    return (
        <main className="p-8">
            <h1 className="mb-4 text-2xl font-bold">Ubah Penduduk</h1>
            <Suspense fallback={<p>Memuat data...</p>}>
                <EditForm params={params} />
            </Suspense>
        </main>
    )
}