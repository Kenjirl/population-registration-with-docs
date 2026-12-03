import type { Metadata } from 'next'
import { Page } from '@/components/ui'
import { savePenduduk } from '../actions'
import { PendudukForm } from '../form'

export const metadata: Metadata = { title: 'Tambah Penduduk' }

export default function TambahPage() {
    return (
        <Page>
            <PendudukForm action={savePenduduk.bind(null, null)} header={{
                crumbs: [{ href: '/', label: 'Beranda' }, { href: '/penduduk', label: 'Data Penduduk' }, { label: 'Tambah' }],
                title: 'Tambah Penduduk',
            }} />
        </Page>
    )
}
