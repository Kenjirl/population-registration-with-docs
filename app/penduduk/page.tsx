import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AdminPill, Badge, GuestPill, button, Card, formatNik, formatTanggal, input, Page, PageHeader } from '@/components/ui'
import { isAdmin } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export const metadata: Metadata = { title: 'Data Penduduk' }

type Props = { searchParams: Promise<{ q?: string; pesan?: string; page?: string; sort?: string; dir?: string }> }

const PER_PAGE = 20
// URL name → column. Only these keys reach .order(); anything else falls back to nama
const SORT = { nama: 'nama', nik: 'nik', lahir: 'tanggal_lahir', dibuat: 'created_at' } as const
type Sort = keyof typeof SORT

const PESAN: Record<string, string> = {
    disimpan: 'Data penduduk berhasil disimpan.',
    dihapus: 'Data penduduk berhasil dihapus.',
}

const GENDER = { L: 'Laki-laki', P: 'Perempuan' } as const

async function PendudukTable({ searchParams }: Props) {
    const { q = '', pesan, page: pageParam, sort: sortParam = '', dir: dirParam } = await searchParams
    const sort: Sort = Object.hasOwn(SORT, sortParam) ? sortParam as Sort : 'nama'
    const dir = dirParam === 'desc' ? 'desc' : 'asc'
    const page = Math.max(1, Number.parseInt(pageParam ?? '', 10) || 1)
    const from = (page - 1) * PER_PAGE
    // shortcut: drops punctuation (e.g. the ' in Ma'ruf) so it can't break the filter syntax; fine for a demo
    const term = q.replace(/[^\p{L}\p{N} ]/gu, '').trim()
    // NIKs are shown in groups ("320101 120590 0001"), so a pasted NIK may contain spaces
    const nikTerm = term.replace(/ /g, '')

    let query = supabase.from('penduduk')
        .select('id, nik, nama, tanggal_lahir, jenis_kelamin, alamat, created_by, created_at', { count: 'exact' })
    if (term) query = query.or(`nama.ilike.*${term}*,nik.ilike.*${nikTerm}*`)
    const [{ data, count, error }, admin, { data: templates }] = await Promise.all([
        // id as tie-breaker so rows with the same name never jump between pages
        query.order(SORT[sort], { ascending: dir === 'asc', nullsFirst: false }).order('id').range(from, from + PER_PAGE - 1),
        isAdmin(),
        supabase.from('template_surat').select('id, nama').order('created_at'),
    ])

    // PostgREST answers a page past the end with PGRST103 instead of an empty list
    const outOfRange = error?.code === 'PGRST103'
    const rows = data ?? []
    const lastPage = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE))
    const defaultSort = sort === 'nama' && dir === 'asc'

    // Paging and sorting links keep the search; defaults are left out to keep URLs short
    const href = (change: { page?: number; sort?: Sort; dir?: string }) => {
        const next = { page: 1, sort, dir, ...change }
        const params = new URLSearchParams()
        if (q) params.set('q', q)
        if (next.sort !== 'nama' || next.dir !== 'asc') { params.set('sort', next.sort); params.set('dir', next.dir) }
        if (next.page > 1) params.set('page', String(next.page))
        return params.size ? `/penduduk?${params}` : '/penduduk'
    }

    const sortHeader = (key: Sort, label: string) => {
        const active = sort === key
        return (
            <th aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined} className="px-4 py-2.5 font-semibold">
                <Link href={href({ sort: key, dir: active && dir === 'asc' ? 'desc' : 'asc' })}
                    className="inline-flex min-h-6 items-center gap-1 whitespace-nowrap hover:text-slate-900 hover:underline">
                    {label}
                    <span aria-hidden="true" className={active ? 'text-slate-900' : 'text-slate-500'}>{active ? (dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                </Link>
            </th>
        )
    }

    const pageLink = (to: number, label: string) => to >= 1 && to <= lastPage
        ? <Link href={href({ page: to })} className={`${button()} min-h-10 text-sm`}>{label}</Link>
        : <span aria-disabled="true" className={`${button()} min-h-10 text-sm text-slate-500 hover:bg-white`}>{label}</span>

    return (
        <>
            {pesan && PESAN[pesan] && (
                <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
                    {PESAN[pesan]}
                </p>
            )}
            <Card>
                <form className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
                    <input name="q" defaultValue={q} placeholder="Cari nama atau NIK" aria-label="Cari nama atau NIK"
                        className={`${input} w-full sm:w-72`} />
                    {/* a new search keeps the sort but starts at page 1 (no page field here) */}
                    {!defaultSort && <><input type="hidden" name="sort" value={sort} /><input type="hidden" name="dir" value={dir} /></>}
                    <button className={button()}>Cari</button>
                    {q && <Link href="/penduduk" className={button()}>Reset</Link>}
                    {count !== null && <span className="text-sm text-slate-600 sm:ml-auto">{count} data ditemukan</span>}
                </form>

                {error && !outOfRange ? (
                    <div role="alert" className="p-6">
                        <p className="font-medium text-red-800">Data penduduk tidak bisa dimuat.</p>
                        <p className="mt-1 text-sm text-slate-700">{error.message}. Muat ulang halaman ini; jika masih gagal, periksa koneksi ke Supabase.</p>
                    </div>
                ) : rows.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                        {outOfRange ? (
                            <>
                                <p className="font-medium">Halaman {page} tidak ada.</p>
                                <Link href={href({ page: 1 })} className={`${button()} mt-4`}>Ke halaman pertama</Link>
                            </>
                        ) : q ? (
                            <>
                                <p className="font-medium">Tidak ada hasil untuk “{q}”.</p>
                                <p className="mt-1 text-sm text-slate-600">Periksa ejaan nama, atau cari dengan sebagian NIK.</p>
                                <Link href="/penduduk" className={`${button()} mt-4`}>Tampilkan semua data</Link>
                            </>
                        ) : (
                            <>
                                <p className="font-medium">Belum ada data penduduk.</p>
                                <p className="mt-1 text-sm text-slate-600">Tambahkan penduduk pertama untuk mulai mencatat.</p>
                                <Link href="/penduduk/baru" className={`${button('primary')} mt-4`}>Tambah penduduk</Link>
                            </>
                        )}
                    </div>
                ) : (<>
                    <div className="relative overflow-x-auto" /* relative keeps the sr-only labels inside the scroller on phones */>
                        <table className="w-full min-w-[1120px] text-left">
                            <thead className="bg-slate-50 text-[13px] text-slate-700">
                                <tr className="border-b border-slate-200">
                                    {sortHeader('nik', 'NIK')}
                                    {sortHeader('nama', 'Nama')}
                                    <th className="px-4 py-2.5 font-semibold">Pembuat</th>
                                    {sortHeader('lahir', 'Tanggal lahir')}
                                    <th className="px-4 py-2.5 font-semibold">Jenis kelamin</th>
                                    <th className="min-w-72 px-4 py-2.5 font-semibold">Alamat</th>
                                    {sortHeader('dibuat', 'Dibuat')}
                                    <th className="sticky right-0 bg-slate-50 px-4 py-2.5"><span className="sr-only">Aksi</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((p) => (
                                    // relative: the name link's ::after stretches over the whole row, so any click on it opens the edit page
                                    <tr key={p.id} className="relative border-b bg-white border-slate-100 last:border-0 hover:bg-slate-50 has-[:popover-open]:bg-slate-50 has-[.row-link:focus-visible]:outline-2 has-[.row-link:focus-visible]:-outline-offset-2 has-[.row-link:focus-visible]:outline-accent">
                                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[13.5px] tabular-nums">{formatNik(p.nik)}</td>
                                        <td className="px-4 py-3">
                                            {/* guests on admin rows get the read-only view, so the link says "lihat" instead of "ubah" */}
                                            <Link href={`/penduduk/${p.id}/edit`} className="row-link font-medium after:absolute after:inset-0 focus-visible:outline-none">
                                                {p.nama}<span className="sr-only">, {admin || p.created_by !== 'admin' ? 'ubah' : 'lihat'} data</span>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">{p.created_by === 'admin' ? <AdminPill /> : <GuestPill />}</td>
                                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{p.tanggal_lahir ? formatTanggal(p.tanggal_lahir) : '-'}</td>
                                        <td className="px-4 py-3">
                                            {p.jenis_kelamin ? <Badge>{GENDER[p.jenis_kelamin as 'L' | 'P']}</Badge> : <span className="text-slate-600">-</span>}
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">{p.alamat ?? '-'}</td>
                                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700">{formatTanggal(p.created_at)}</td>
                                        {/* sticky: on narrow screens the table scrolls, but the Cetak button (and its menu) stays in view */}
                                        <td className="sticky right-0 whitespace-nowrap bg-inherit px-4 py-1.5 text-right">
                                            <CetakMenu id={p.id} nama={p.nama} templates={templates ?? []} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
                        <span>Menampilkan {from + 1}–{from + rows.length} dari {count}</span>
                        {lastPage > 1 && (
                            <nav aria-label="Halaman" className="flex items-center gap-2 sm:ml-auto">
                                {pageLink(page - 1, 'Sebelumnya')}
                                <span className="px-1">Halaman {page} dari {lastPage}</span>
                                {pageLink(page + 1, 'Berikutnya')}
                            </nav>
                        )}
                    </div>
                </>)}
            </Card>
        </>
    )
}

// Native popover: no JS, closes on Escape or a click outside. Anchored to its button below,
// flipping above when there is no room. Browsers without anchor positioning show it centred instead.
function CetakMenu({ id, nama, templates }: { id: string; nama: string; templates: { id: string; nama: string }[] }) {
    const menuId = `cetak-${id}`
    return (
        <>
            {/* relative z-10: sits above the row's stretched edit link */}
            <button popoverTarget={menuId} className={`${button()} relative z-10 min-h-10 text-sm`}>
                Cetak Dokumen<span className="sr-only">: {nama}</span>
                <span aria-hidden="true" className="ml-1.5 text-slate-500">▾</span>
            </button>
            <div id={menuId} popover="auto"
                className="inset-auto m-0 my-1 w-72 rounded-lg border border-slate-200 bg-white p-1.5 text-left text-slate-900 shadow-lg [position-area:bottom_span-left] [position-try-fallbacks:flip-block]">
                <p className="px-2.5 pb-1 pt-1.5 text-[13px] text-slate-600">Pilih dokumen</p>
                {templates.length === 0 && (
                    <Link href="/template" className="flex min-h-11 items-center rounded-md px-2.5 hover:bg-slate-100 focus-visible:bg-slate-100">
                        Belum ada template. Unggah dulu.
                    </Link>
                )}
                {templates.map((t) => (
                    <div key={t.id} className="flex items-center gap-1">
                        <a href={`/penduduk/${id}/cetak?template=${t.id}`} target="_blank"
                            className="flex min-h-11 min-w-0 flex-1 items-center rounded-md px-2.5 font-medium hover:bg-slate-100 focus-visible:bg-slate-100">
                            {t.nama}
                        </a>
                        <a href={`/api/penduduk/${id}/surat?template=${t.id}`}
                            className="flex min-h-11 items-center rounded-md px-2.5 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus-visible:bg-slate-100">
                            Unduh<span className="sr-only"> {t.nama} (.docx)</span>
                        </a>
                    </div>
                ))}
            </div>
        </>
    )
}

function TableSkeleton() {
    return (
        <Card>
            <div className="border-b border-slate-200 p-4"><div className="h-11 w-full rounded-md bg-slate-100 sm:w-72" /></div>
            <div aria-busy="true" aria-label="Memuat data penduduk" className="divide-y divide-slate-100">
                {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-6 px-4 py-4">
                        <div className="h-4 w-40 rounded bg-slate-200" />
                        <div className="h-4 w-32 rounded bg-slate-200" />
                        <div className="hidden h-4 w-48 rounded bg-slate-200 sm:block" />
                    </div>
                ))}
            </div>
        </Card>
    )
}

export default function PendudukPage({ searchParams }: Props) {
    return (
        <Page>
            <PageHeader
                crumbs={[{ href: '/', label: 'Beranda' }, { label: 'Data Penduduk' }]}
                title="Data Penduduk"
                description="Cari, ubah, dan cetak surat keterangan penduduk Desa."
                actions={<Link href="/penduduk/baru" className={button('primary')}>Tambah penduduk</Link>}
            />
            <Suspense fallback={<TableSkeleton />}>
                <PendudukTable searchParams={searchParams} />
            </Suspense>
        </Page>
    )
}
