import type { Metadata } from 'next'
import { Page, PageHeader } from '@/components/ui'
import { savePenduduk } from '../actions'
import { PendudukForm } from '../form'

export const metadata: Metadata = { title: 'Tambah Penduduk' }

export default function TambahPage() {
    return (
        <Page>
            <div className="max-w-3xl">
                <PageHeader
                    crumbs={[{ href: '/', label: 'Beranda' }, { href: '/penduduk', label: 'Data Penduduk' }, { label: 'Tambah' }]}
                    title="Tambah Penduduk"
                />
                <PendudukForm action={savePenduduk.bind(null, null)} />
            </div>
        </Page>
    )
}
