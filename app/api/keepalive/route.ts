import { supabase } from '@/lib/supabase'

// Daily cron: wipes everything guests wrote. The deletes also count as activity, which keeps Supabase from pausing.
export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET
    // Without the !secret check, a missing env var would make "Bearer undefined" a valid password
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
        return new Response('Unauthorized', { status: 401 })
    }

    const templates = await supabase.from('template_surat').delete().eq('created_by', 'guest').select('file_path')
    if (templates.error) return new Response(`Supabase error: ${templates.error.message}`, { status: 500 })

    // Rows are gone at this point, so remove their files too or they stay in the bucket with nothing pointing to them
    if (templates.data.length) {
        const { error } = await supabase.storage.from('templates').remove(templates.data.map(t => t.file_path))
        if (error) return new Response(`Storage error: ${error.message}`, { status: 500 })
    }

    const penduduk = await supabase.from('penduduk').delete().eq('created_by', 'guest')
    if (penduduk.error) return new Response(`Supabase error: ${penduduk.error.message}`, { status: 500 })

    return new Response(`ok, removed ${templates.data.length} guest templates`)
}
