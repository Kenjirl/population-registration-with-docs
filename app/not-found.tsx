import Link from 'next/link'
import { button, Page, PageHeader } from '@/components/ui'

export default function NotFound() {
    return (
        <Page>
            <PageHeader
                crumbs={[{ href: '/', label: 'Beranda' }, { label: 'Tidak ditemukan' }]}
                title="Halaman tidak ditemukan"
                description="Alamat ini salah, atau data penduduk yang dicari sudah dihapus."
            />
            <Link href="/penduduk" className={button('primary')}>Buka Data Penduduk</Link>
        </Page>
    )
}
