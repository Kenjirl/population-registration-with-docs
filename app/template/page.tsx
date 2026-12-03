import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AdminPill, button, Card, Page, PageHeader } from '@/components/ui'
import { isAdmin } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { MAX_BYTES, TAGS } from '@/lib/surat'
import { DeleteButton } from '../penduduk/form'
import { deleteTemplate } from './actions'
import { UploadForm } from './form'

export const metadata: Metadata = { title: 'Template Surat' }

type Props = { searchParams: Promise<{ pesan?: string }> }

const PESAN: Record<string, string> = {
    diunggah: 'Template berhasil diunggah.',
    dihapus: 'Template berhasil dihapus.',
}

const formatTanggal = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })

async function TemplateList({ searchParams }: Props) {
    const { pesan } = await searchParams
    const [{ data, error }, admin] = await Promise.all([
        supabase.from('template_surat').select('id, nama, created_by, created_at').order('created_at'),
        isAdmin(),
    ])

    return (
        <>
            {pesan && PESAN[pesan] && (
                <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
                    {PESAN[pesan]}
                </p>
            )}
            <Card>
                <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">Daftar template</h2>
                {error ? (
                    <div role="alert" className="p-6">
                        <p className="font-medium text-red-800">Template tidak bisa dimuat.</p>
                        <p className="mt-1 text-sm text-slate-700">{error.message}. Muat ulang halaman ini.</p>
                    </div>
                ) : data.length === 0 ? (
                    <p className="px-6 py-12 text-center text-slate-600">Belum ada template. Unggah template pertama lewat formulir unggah.</p>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {data.map((t) => (
                            <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">
                                        {t.nama}
                                        {t.created_by === 'admin' && <span className="ml-2 align-middle"><AdminPill /></span>}
                                    </p>
                                    <p className="text-sm text-slate-600">Diunggah {formatTanggal(t.created_at)}</p>
                                </div>
                                <div className="flex gap-2">
                                    <a href={`/api/template/${t.id}`} className={`${button()} min-h-10 text-sm`}>
                                        Unduh<span className="sr-only"> {t.nama}</span>
                                    </a>
                                    {/* Display only: deleteTemplate checks ownership again on the server */}
                                    {(admin || t.created_by !== 'admin') && (
                                        <DeleteButton action={deleteTemplate.bind(null, t.id)} nama={t.nama}
                                            label={<>Hapus<span className="sr-only"> {t.nama}</span></>} className="min-h-10 text-sm" />
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </>
    )
}

function ListSkeleton() {
    return (
        <Card>
            <div className="border-b border-slate-200 px-4 py-3"><div className="h-5 w-32 rounded bg-slate-200" /></div>
            <div aria-busy="true" aria-label="Memuat template" className="divide-y divide-slate-100">
                {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-2 px-4 py-4">
                        <div className="h-4 w-56 rounded bg-slate-200" />
                        <div className="h-3 w-28 rounded bg-slate-100" />
                    </div>
                ))}
            </div>
        </Card>
    )
}

export default function TemplatePage({ searchParams }: Props) {
    return (
        <Page>
            <PageHeader
                crumbs={[{ href: '/', label: 'Beranda' }, { label: 'Template Surat' }]}
                title="Template Surat"
                description="Template .docx yang dipakai untuk mencetak surat penduduk."
            />
            <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
                <Suspense fallback={<ListSkeleton />}>
                    <TemplateList searchParams={searchParams} />
                </Suspense>
                <div className="space-y-4">
                    <UploadForm maxBytes={MAX_BYTES} />
                    <Card className="p-5 sm:p-6">
                        <h2 className="font-semibold">Tag yang bisa dipakai</h2>
                        <p className="mt-1 text-sm text-slate-600">Tulis di dokumen Word persis seperti ini, lengkap dengan kurung kurawal.</p>
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                            {TAGS.map((tag) => (
                                <li key={tag}><code className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[13px]">{`{${tag}}`}</code></li>
                            ))}
                        </ul>
                    </Card>
                </div>
            </div>
        </Page>
    )
}
