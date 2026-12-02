import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import { supabase } from '@/lib/supabase'
import type { Penduduk } from '@/app/penduduk/actions'

const TEMPLATE = 'surat-keterangan-domisili.docx'
const JENIS_KELAMIN = { L: 'Laki-laki', P: 'Perempuan' }

// "1990-01-01" -> "01 Januari 1990"
const formatTanggal = (date: Date) =>
    date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })

export async function GET(_req: Request, ctx: RouteContext<'/api/penduduk/[id]/surat'>) {
    const { id } = await ctx.params

    const { data: p } = await supabase.from('penduduk').select('*').eq('id', id).maybeSingle<Penduduk>()
    if (!p) return new Response('Penduduk tidak ditemukan', { status: 404 })

    const { data: file, error } = await supabase.storage.from('templates').download(TEMPLATE)
    if (error) return new Response(`Template tidak bisa diambil: ${error.message}`, { status: 500 })

    try {
        const doc = new Docxtemplater(new PizZip(await file.arrayBuffer()), {
            paragraphLoop: true,
            linebreaks: true, // a newline in alamat becomes a line break in Word
            nullGetter: () => '', // empty column -> empty text, not "undefined"
        })

        doc.render({
            ...p,
            tanggal_lahir: p.tanggal_lahir ? formatTanggal(new Date(`${p.tanggal_lahir}T00:00:00+07:00`)) : '',
            jenis_kelamin: p.jenis_kelamin ? JENIS_KELAMIN[p.jenis_kelamin] : '',
            tanggal_surat: formatTanggal(new Date()),
        })

        return new Response(new Uint8Array(doc.toBuffer()), {
            headers: {
                'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'Content-Disposition': `attachment; filename="surat-domisili-${p.nik}.docx"`,
            },
        })
    } catch (e) {
        // docxtemplater lists every broken tag (e.g. "{nama" with no closing brace)
        const details = (e as { properties?: { errors?: { message: string }[] } }).properties?.errors
        const message = details?.map((d) => d.message).join('\n') ?? String(e)
        return new Response(`Template bermasalah:\n${message}`, { status: 500 })
    }
}