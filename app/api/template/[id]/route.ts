import { supabase } from '@/lib/supabase'
import { UUID } from '@/lib/surat'

// Downloads the blank template (tags still in it), looked up by id like the letter route
export async function GET(_req: Request, ctx: RouteContext<'/api/template/[id]'>) {
    const { id } = await ctx.params
    if (!UUID.test(id)) return new Response('Template tidak ditemukan', { status: 404 })

    const { data: t } = await supabase.from('template_surat').select('nama, file_path').eq('id', id).maybeSingle()
    if (!t) return new Response('Template tidak ditemukan', { status: 404 })

    const { data: file, error } = await supabase.storage.from('templates').download(t.file_path)
    if (error) return new Response(`Template tidak bisa diambil: ${error.message}`, { status: 500 })

    return new Response(file, {
        headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            // filename* carries the real name (any language); filename is the ASCII fallback
            'Content-Disposition': `attachment; filename="template.docx"; filename*=UTF-8''${encodeURIComponent(t.nama)}.docx`,
        },
    })
}
