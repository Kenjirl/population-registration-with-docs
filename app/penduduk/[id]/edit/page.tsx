import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Card, Page, PageHeader } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { deletePenduduk, savePenduduk, type Penduduk } from '../../actions'
import { DeleteButton, PendudukForm } from '../../form'

export const metadata: Metadata = { title: 'Ubah Data Penduduk' }

type Props = { params: Promise<{ id: string }> }

async function EditForm({ params }: Props) {
    const { id } = await params
    const { data } = await supabase.from('penduduk').select('*').eq('id', id).maybeSingle<Penduduk>()
    if (!data) notFound()

    return (
        <>
            <PendudukForm action={savePenduduk.bind(null, id)} penduduk={data} />
            {/* not <Card>: its slate border would win over the red one */}
            <section aria-labelledby="zona" className="mt-10 rounded-lg border border-red-200 bg-white p-5 sm:p-6">
                <h2 id="zona" className="font-semibold text-red-800">Zona berbahaya</h2>
                <p className="mb-4 mt-1 text-sm text-slate-700">
                    Menghapus data {data.nama} tidak bisa dibatalkan.
                </p>
                <DeleteButton action={deletePenduduk.bind(null, id)} />
            </section>
        </>
    )
}

function FormSkeleton() {
    return (
        <div aria-busy="true" aria-label="Memuat data penduduk" className="space-y-4">
            {[0, 1].map((i) => (
                <Card key={i} className="space-y-4 p-6">
                    <div className="h-5 w-24 rounded bg-slate-200" />
                    <div className="h-11 rounded-md bg-slate-100" />
                    <div className="h-11 rounded-md bg-slate-100" />
                </Card>
            ))}
        </div>
    )
}

export default function EditPage({ params }: Props) {
    return (
        <Page>
            <div className="max-w-3xl">
                <PageHeader
                    crumbs={[{ href: '/', label: 'Beranda' }, { href: '/penduduk', label: 'Data Penduduk' }, { label: 'Ubah' }]}
                    title="Ubah Data Penduduk"
                />
                <Suspense fallback={<FormSkeleton />}>
                    <EditForm params={params} />
                </Suspense>
            </div>
        </Page>
    )
}
