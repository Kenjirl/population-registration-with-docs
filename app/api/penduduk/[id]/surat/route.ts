import { supabase } from '@/lib/supabase'
import { compileTemplate, templateError, UUID } from '@/lib/surat'
import type { Penduduk } from '@/app/penduduk/actions'

const JENIS_KELAMIN = { L: 'Laki-laki', P: 'Perempuan' }

// "1990-01-01" -> "01 Januari 1990"
const formatTanggal = (date: Date) =>
    date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })

// "Surat Keterangan Domisili" -> "surat-keterangan-domisili", safe inside a Content-Disposition header
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'surat'

export async function GET(req: Request, ctx: RouteContext<'/api/penduduk/[id]/surat'>) {
    const { id } = await ctx.params
    const templateId = new URL(req.url).searchParams.get('template')
    // Postgres rejects a malformed uuid with an error, so answer that as "not found" before querying
    if (templateId && !UUID.test(templateId)) return new Response('Template tidak ditemukan', { status: 404 })

    // Looked up by id, never by a file name from the URL; without one, the oldest admin template
    const template = templateId
        ? supabase.from('template_surat').select('nama, file_path').eq('id', templateId)
        : supabase.from('template_surat').select('nama, file_path').eq('created_by', 'admin').order('created_at').limit(1)

    const [{ data: p }, { data: t }] = await Promise.all([
        supabase.from('penduduk').select('*').eq('id', id).maybeSingle<Penduduk>(),
        template.maybeSingle(),
    ])
    if (!p) return new Response('Penduduk tidak ditemukan', { status: 404 })
    if (!t) return new Response('Template tidak ditemukan', { status: 404 })

    const { data: file, error } = await supabase.storage.from('templates').download(t.file_path)
    if (error) return new Response(`Template tidak bisa diambil: ${error.message}`, { status: 500 })

    try {
        const doc = compileTemplate(await file.arrayBuffer())
        doc.render({
            ...p,
            tanggal_lahir: p.tanggal_lahir ? formatTanggal(new Date(`${p.tanggal_lahir}T00:00:00+07:00`)) : '',
            jenis_kelamin: p.jenis_kelamin ? JENIS_KELAMIN[p.jenis_kelamin] : '',
            tanggal_surat: formatTanggal(new Date()),
        })

        return new Response(new Uint8Array(doc.toBuffer()), {
            headers: {
                'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'Content-Disposition': `attachment; filename="${slug(t.nama)}-${p.nik}.docx"`,
            },
        })
    } catch (e) {
        return new Response(`Template bermasalah:\n${templateError(e)}`, { status: 500 })
    }
}
