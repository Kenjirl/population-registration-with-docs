import type { Metadata } from 'next'
import Form from 'next/form'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { AdminPill, Badge, GuestPill, button, Card, formatNik, formatTanggal, Page, PageHeader } from '@/components/ui'
import { AutoSubmitSelect } from '@/components/auto-submit-select'
import { FilterBuilder } from '@/components/filter-builder'
import { QuickViewDrawer, QuickViewLink } from '@/components/quick-view'
import { isAdmin } from '@/lib/auth'
import { searchFilter } from '@/lib/cari'
import { supabase } from '@/lib/supabase'
import { UUID } from '@/lib/surat'
import { awalHari, hariBerikutnya, parseRentang } from '@/lib/tanggal'
import { lahirPalingLambat, parseUmur, umur } from '@/lib/umur'
import type { Penduduk } from './actions'

export const metadata: Metadata = { title: 'Data Penduduk' }

// agama and jk may repeat (?agama=Islam&agama=Kristen): ticked checkboxes submit that way
type Props = { searchParams: Promise<{ q?: string; page?: string; sort?: string; dir?: string; agama?: string | string[]; umur?: string; lahir?: string; dibuat?: string; jk?: string | string[]; per?: string; lihat?: string }> }

// Rows-per-page choices; anything else in ?per= falls back to 20
const PER_PAGE = [10, 20, 50, 100]
// URL name → column. Only these keys reach .order(); anything else falls back to nama
const SORT = { nama: 'nama', nik: 'nik', lahir: 'tanggal_lahir', dibuat: 'created_at' } as const
type Sort = keyof typeof SORT

const GENDER = { L: 'Laki-laki', P: 'Perempuan' } as const

// Filters from the toolbar or the landing-page chart; "-" means "not filled in". Values outside these lists are ignored.
type Filter = { agama: string[]; jk: string[]; umur?: string; lahir?: string; dibuat?: string }
const BELUM = 'Belum diisi'

const list = (v?: string | string[]) => [...new Set((Array.isArray(v) ? v : v ? [v] : []).map((s) => s.trim()).filter(Boolean))]

// PostgREST list syntax: values in double quotes, with " and \ escaped, so a comma or bracket in a value can't break the filter
const quote = (v: string) => `"${v.replace(/["\\]/g, (c) => `\\${c}`)}"`

// column IN (values), where "-" also matches empty (null)
function anyOf<Q extends { in: (c: string, v: string[]) => Q; is: (c: string, v: null) => Q; or: (f: string) => Q }>(query: Q, column: string, values: string[]) {
    const filled = values.filter((v) => v !== '-')
    if (!values.includes('-')) return query.in(column, filled)
    if (!filled.length) return query.is(column, null)
    return query.or(`${column}.is.null,${column}.in.(${filled.map(quote).join(',')})`)
}

async function PendudukTable({ searchParams }: Props) {
    const { q = '', page: pageParam, sort: sortParam = '', dir: dirParam, per: perParam, lihat, ...rawFilter } = await searchParams
    const perPage = PER_PAGE.find((n) => String(n) === perParam) ?? 20
    const umur = parseUmur(rawFilter.umur)
    const lahir = parseRentang(rawFilter.lahir)
    const dibuat = parseRentang(rawFilter.dibuat)
    const filter: Filter = {
        agama: list(rawFilter.agama),
        jk: list(rawFilter.jk).filter((v) => ['L', 'P', '-'].includes(v)),
        umur: umur ? rawFilter.umur : undefined,
        lahir: lahir ? rawFilter.lahir : undefined,
        dibuat: dibuat ? rawFilter.dibuat : undefined,
    }
    const filtered = Boolean(filter.agama.length || filter.jk.length || umur || lahir || dibuat)
    const sort: Sort = Object.hasOwn(SORT, sortParam) ? sortParam as Sort : 'nama'
    const dir = dirParam === 'desc' ? 'desc' : 'asc'
    const page = Math.max(1, Number.parseInt(pageParam ?? '', 10) || 1)
    const from = (page - 1) * perPage
    const search = searchFilter(q)

    let query = supabase.from('penduduk')
        .select('id, nik, nama, tanggal_lahir, jenis_kelamin, alamat, created_by, created_at', { count: 'exact' })
    if (search) query = query.or(search)
    if (filter.agama.length) query = anyOf(query, 'agama', filter.agama)
    if (filter.jk.length) query = anyOf(query, 'jenis_kelamin', filter.jk)
    if (umur === '-') query = query.is('tanggal_lahir', null)
    else if (umur) {
        await connection() // today's date must be read per request, not at prerender
        const hariIni = new Date().toISOString().slice(0, 10)
        // age >= min: born on or before that cut-off. min 0 adds no bound, so future dates count as 0–17 like in the chart
        if (umur.min > 0) query = query.lte('tanggal_lahir', lahirPalingLambat(hariIni, umur.min))
        // age <= max: not old enough to be max + 1
        if (umur.max !== undefined) query = query.gt('tanggal_lahir', lahirPalingLambat(hariIni, umur.max + 1))
    }
    if (lahir?.dari) query = query.gte('tanggal_lahir', lahir.dari)
    if (lahir?.sampai) query = query.lte('tanggal_lahir', lahir.sampai)
    // created_at is a timestamp: a day runs from its Jakarta midnight up to (not including) the next one
    if (dibuat?.dari) query = query.gte('created_at', awalHari(dibuat.dari))
    if (dibuat?.sampai) query = query.lt('created_at', awalHari(hariBerikutnya(dibuat.sampai)))
    const [{ data, count, error }, admin, { data: templates }, { data: optionRows }, { data: dilihat }] = await Promise.all([
        // id as tie-breaker so rows with the same name never jump between pages
        query.order(SORT[sort], { ascending: dir === 'asc', nullsFirst: false }).order('id').range(from, from + perPage - 1),
        isAdmin(),
        supabase.from('template_surat').select('id, nama').order('created_at'),
        // counts per value, grouped in the database (supabase/performance.sql)
        supabase.rpc('sebaran_penduduk'),
        // ?lihat= comes from the URL: anything that isn't a UUID never reaches the query, and no match shows no drawer
        typeof lihat === 'string' && UUID.test(lihat)
            ? supabase.from('penduduk').select('*').eq('id', lihat).maybeSingle<Penduduk & { created_at: string }>()
            : { data: null },
    ])
    // Checklist options with how many residents have each; a value typed into the URL stays listed even with 0
    const tally = (column: 'agama' | 'jenis_kelamin', selected: string[]) => {
        const n = new Map(selected.map((v) => [v, 0]))
        for (const r of (optionRows ?? []) as { agama: string | null; jenis_kelamin: string | null; jumlah: number }[]) n.set(r[column] ?? '-', (n.get(r[column] ?? '-') ?? 0) + r.jumlah)
        return n
    }
    const agamaCount = tally('agama', filter.agama)
    const jkCount = tally('jenis_kelamin', filter.jk)
    const agamaOptions = [...agamaCount].filter(([v]) => v !== '-').sort(([a], [b]) => a.localeCompare(b, 'id'))
        .map(([value, count]) => ({ value, label: value, count }))

    // PostgREST answers a page past the end with PGRST103 instead of an empty list
    const outOfRange = error?.code === 'PGRST103'
    const rows = data ?? []
    const lastPage = Math.max(1, Math.ceil((count ?? 0) / perPage))
    const defaultSort = sort === 'nama' && dir === 'asc'

    // Paging and sorting links keep the search and filters; defaults are left out to keep URLs short
    const href = (change: { page?: number; sort?: Sort; dir?: string }) => {
        const next = { page: 1, sort, dir, ...change }
        const params = new URLSearchParams()
        if (q) params.set('q', q)
        for (const v of filter.agama) params.append('agama', v)
        for (const v of filter.jk) params.append('jk', v)
        if (filter.umur) params.set('umur', filter.umur)
        if (filter.lahir) params.set('lahir', filter.lahir)
        if (filter.dibuat) params.set('dibuat', filter.dibuat)
        if (next.sort !== 'nama' || next.dir !== 'asc') { params.set('sort', next.sort); params.set('dir', next.dir) }
        if (perPage !== 20) params.set('per', String(perPage))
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
            <Card>
                {/* key: remount after every navigation so the fields show the URL, e.g. after Reset */}
                <Form id="cari" action="/penduduk" scroll={false} key={JSON.stringify([q, filter, sort, dir, perPage])}
                    className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/60 p-4 text-sm">
                    {/* choosing a filter value submits this form, which has no page field, so it goes back to page 1 */}
                    <FilterBuilder
                        active={[
                            ...(filter.agama.length ? [{ key: 'agama', values: filter.agama }] : []),
                            ...(filter.umur ? [{ key: 'umur', values: [filter.umur] }] : []),
                            ...(filter.jk.length ? [{ key: 'jk', values: filter.jk }] : []),
                            ...(filter.lahir ? [{ key: 'lahir', values: [filter.lahir] }] : []),
                            ...(filter.dibuat ? [{ key: 'dibuat', values: [filter.dibuat] }] : []),
                        ]}
                        fields={[
                            { key: 'agama', label: 'Agama', options: [...agamaOptions, { value: '-', label: BELUM, count: agamaCount.get('-') ?? 0 }] },
                            { key: 'umur', label: 'Umur', kind: 'umur' },
                            { key: 'jk', label: 'Jenis kelamin', options: [...Object.entries(GENDER), ['-', BELUM]].map(([value, label]) => ({ value, label, count: jkCount.get(value) ?? 0 })) },
                            { key: 'lahir', label: 'Tanggal lahir', kind: 'tanggal' },
                            { key: 'dibuat', label: 'Tanggal dibuat', kind: 'tanggal' },
                        ]} />
                    {(q || filtered) && (
                        <Link href={perPage === 20 ? '/penduduk' : `/penduduk?per=${perPage}`}
                            className="inline-flex min-h-9 items-center rounded-full px-2.5 font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline">
                            Reset
                        </Link>
                    )}
                    {/* a new search keeps the sort but starts at page 1 (no page field here) */}
                    {!defaultSort && <><input type="hidden" name="sort" value={sort} /><input type="hidden" name="dir" value={dir} /></>}
                    {/* the rows-per-page select in the footer belongs to this form; without a footer, keep the choice here */}
                    {rows.length === 0 && perPage !== 20 && <input type="hidden" name="per" value={perPage} />}
                    <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
                        <span className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
                            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500">
                                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                            <input name="q" type="search" defaultValue={q} placeholder="Cari nama atau NIK" aria-label="Cari nama atau NIK"
                                className="block min-h-9 w-full rounded-full border border-slate-200 bg-white pl-9 pr-4 focus-visible:border-accent focus-visible:outline-offset-0" />
                        </span>
                        <button className="inline-flex min-h-9 items-center rounded-full border border-slate-200 bg-white px-3.5 font-medium hover:bg-slate-50">Cari</button>
                    </div>
                </Form>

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
                        ) : q || filtered ? (
                            <>
                                <p className="font-medium">{q ? `Tidak ada hasil untuk “${q}”.` : 'Tidak ada data dengan filter ini.'}</p>
                                <p className="mt-1 text-sm text-slate-600">{q ? 'Periksa ejaan nama, atau cari dengan sebagian NIK.' : 'Ubah filter di atas, atau tekan Reset untuk melihat semua data.'}</p>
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
                                    <th className="whitespace-nowrap px-4 py-2.5 font-semibold">Jenis kelamin</th>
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
                                            <QuickViewLink id={p.id} href={`/penduduk/${p.id}/edit`} className="row-link font-medium after:absolute after:inset-0 focus-visible:outline-none">
                                                {p.nama}<span className="sr-only">, lihat data</span>
                                            </QuickViewLink>
                                        </td>
                                        <td className="px-4 py-3">{p.created_by === 'admin' ? <AdminPill /> : <GuestPill />}</td>
                                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{p.tanggal_lahir ? formatTanggal(p.tanggal_lahir) : '-'}</td>
                                        <td className="whitespace-nowrap px-4 py-3">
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
                        <label className="flex items-center gap-2 whitespace-nowrap">
                            Baris per halaman
                            <AutoSubmitSelect form="cari" name="per" defaultValue={perPage} className="min-h-8 rounded-md border border-slate-300 bg-white py-0.5 pl-2 pr-1 tabular-nums hover:border-slate-400">
                                {PER_PAGE.map((n) => <option key={n} value={n}>{n}</option>)}
                            </AutoSubmitSelect>
                        </label>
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
            {/* key: a different resident gets a fresh dialog */}
            {dilihat && <QuickView key={dilihat.id} p={dilihat} admin={admin} templates={templates ?? []} />}
        </>
    )
}

async function QuickView({ p, admin, templates }: { p: Penduduk & { created_at: string }; admin: boolean; templates: { id: string; nama: string }[] }) {
    await connection() // the age needs today's date per request
    const hariIni = new Date().toISOString().slice(0, 10)
    const rows: [string, string | null][] = [
        ['Tempat lahir', p.tempat_lahir],
        ['Tanggal lahir', p.tanggal_lahir && `${formatTanggal(p.tanggal_lahir)} (${umur(p.tanggal_lahir, hariIni)} tahun)`],
        ['Jenis kelamin', p.jenis_kelamin && GENDER[p.jenis_kelamin]],
        ['Agama', p.agama],
        ['Pekerjaan', p.pekerjaan],
        ['Alamat', p.alamat],
        ['Dibuat', formatTanggal(p.created_at)],
    ]
    return (
        <QuickViewDrawer id={p.id} labelledBy="lihat-nama">
            <div className="flex h-full flex-col">
                <div className="flex items-start gap-3 border-b border-slate-200 p-5">
                    <div className="min-w-0 flex-1">
                        <h2 id="lihat-nama" className="text-lg font-semibold">{p.nama}</h2>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-mono tabular-nums text-slate-700">{formatNik(p.nik)}</span>
                            {p.created_by === 'admin' ? <AdminPill /> : <GuestPill />}
                        </p>
                    </div>
                    {/* method="dialog": closes the dialog without JS of its own; onClose then updates the URL */}
                    <form method="dialog"><button aria-label="Tutup" className={`${button()} min-h-10 px-3`}>✕</button></form>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                    <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 text-sm">
                        {rows.map(([label, value]) => (
                            <div key={label} className="contents">
                                <dt className="text-slate-600">{label}</dt>
                                <dd className={value ? '' : 'text-slate-600'}>{value || '-'}</dd>
                            </div>
                        ))}
                    </dl>
                    <h3 className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">Cetak dokumen</h3>
                    {templates.length === 0 && (
                        <Link href="/template" className="mt-2 flex min-h-11 items-center font-medium underline-offset-4 hover:underline">Belum ada template. Unggah dulu.</Link>
                    )}
                    <ul className="mt-1">
                        {templates.map((t) => (
                            <li key={t.id} className="flex items-center gap-1">
                                <a href={`/penduduk/${p.id}/cetak?template=${t.id}`} target="_blank"
                                    className="flex min-h-11 min-w-0 flex-1 items-center rounded-md px-2 font-medium hover:bg-slate-100">
                                    {t.nama}
                                </a>
                                <a href={`/api/penduduk/${p.id}/surat?template=${t.id}`}
                                    className="flex min-h-11 items-center rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900">
                                    Unduh<span className="sr-only"> {t.nama} (.docx)</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
                    <form method="dialog"><button className={button()}>Tutup</button></form>
                    {/* same rule as the edit page: guests can't change admin rows (the server checks again on save) */}
                    {(admin || p.created_by !== 'admin') && <Link href={`/penduduk/${p.id}/edit`} className={button('primary')}>Ubah data</Link>}
                </div>
            </div>
        </QuickViewDrawer>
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
