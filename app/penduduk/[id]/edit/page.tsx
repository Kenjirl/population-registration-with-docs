import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Card, Page, PageHeader } from '@/components/ui'
import { isAdmin } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { deletePenduduk, savePenduduk, type Penduduk } from '../../actions'
import { DeleteButton, PendudukForm } from '../../form'

export const metadata: Metadata = { title: 'Ubah Data Penduduk' }

type Props = { params: Promise<{ id: string }> }

const HEADER = {
    crumbs: [{ href: '/', label: 'Beranda' }, { href: '/penduduk', label: 'Data Penduduk' }, { label: 'Ubah' }],
    title: 'Ubah Data Penduduk',
}

async function EditForm({ params }: Props) {
    const { id } = await params
    const [{ data }, admin] = await Promise.all([
        supabase.from('penduduk').select('*').eq('id', id).maybeSingle<Penduduk>(),
        isAdmin(),
    ])
    if (!data) notFound()
    // Display only: savePenduduk and deletePenduduk check ownership again on the server
    const locked = data.created_by === 'admin' && !admin

    return (
        <>
            <PendudukForm action={savePenduduk.bind(null, id)} penduduk={data} locked={locked} header={HEADER} />
            {/* not <Card>: its slate border would win over the red one */}
            {!locked && (
                <section aria-labelledby="zona" className="mt-4 rounded-lg border border-red-200 bg-white p-5 sm:p-6">
                    <h2 id="zona" className="font-semibold text-red-800">Zona berbahaya</h2>
                    <p className="mb-4 mt-1 text-sm text-slate-700">
                        Menghapus data {data.nama} tidak bisa dibatalkan.
                    </p>
                    <DeleteButton action={deletePenduduk.bind(null, id)} nama={data.nama} />
                </section>
            )}
        </>
    )
}

function FormSkeleton() {
    return (
        <>
            <PageHeader {...HEADER} />
            <div aria-busy="true" aria-label="Memuat data penduduk" className="space-y-4">
                {[0, 1].map((i) => (
                    <Card key={i} className="space-y-4 p-6">
                        <div className="h-5 w-24 rounded bg-slate-200" />
                        <div className="h-11 rounded-md bg-slate-100" />
                        <div className="h-11 rounded-md bg-slate-100" />
                    </Card>
                ))}
            </div>
        </>
    )
}

export default function EditPage({ params }: Props) {
    return (
        <Page>
            <Suspense fallback={<FormSkeleton />}>
                <EditForm params={params} />
            </Suspense>
        </Page>
    )
}
