import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { supabase } from '@/lib/supabase'
import seedPenduduk from '@/supabase/seed/penduduk.json'
import seedTemplates from '@/supabase/seed/template_surat.json'

// Daily cron: wipes everything guests wrote, then puts back any admin seed data that was deleted.
// The queries also count as activity, which keeps Supabase from pausing.
export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET
    // Without the !secret check, a missing env var would make "Bearer undefined" a valid password
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
        return new Response('Unauthorized', { status: 401 })
    }

    try {
        const guestTemplates = await deleteGuestData()
        const restored = await restorePenduduk()
        const restoredTemplates = await restoreTemplates()
        return new Response(`ok, removed ${guestTemplates} guest templates, restored ${restored} penduduk and ${restoredTemplates} templates`)
    } catch (e) {
        return new Response(String(e instanceof Error ? e.message : e), { status: 500 })
    }
}

async function deleteGuestData() {
    const templates = await supabase.from('template_surat').delete().eq('created_by', 'guest').select('file_path')
    if (templates.error) throw new Error(`Supabase error: ${templates.error.message}`)

    // Rows are gone at this point, so remove their files too or they stay in the bucket with nothing pointing to them
    if (templates.data.length) {
        const { error } = await supabase.storage.from('templates').remove(templates.data.map(t => t.file_path))
        if (error) throw new Error(`Storage error: ${error.message}`)
    }

    const penduduk = await supabase.from('penduduk').delete().eq('created_by', 'guest')
    if (penduduk.error) throw new Error(`Supabase error: ${penduduk.error.message}`)
    return templates.data.length
}

// Matched by NIK: a seed row an admin edited stays as edited, only deleted ones come back
async function restorePenduduk() {
    const { data, error } = await supabase.from('penduduk').select('nik').in('nik', seedPenduduk.map(p => p.nik))
    if (error) throw new Error(`Supabase error: ${error.message}`)

    const have = new Set(data.map(p => p.nik))
    const missing = seedPenduduk.filter(p => !have.has(p.nik)).map(p => ({ ...p, created_by: 'admin' }))
    if (missing.length) {
        const { error } = await supabase.from('penduduk').insert(missing)
        if (error) throw new Error(`Supabase error: ${error.message}`)
    }
    return missing.length
}

// Matched by file_path; the .docx files ship with the route via outputFileTracingIncludes in next.config.ts
async function restoreTemplates() {
    const { data, error } = await supabase.from('template_surat').select('file_path').in('file_path', seedTemplates.map(t => t.file_path))
    if (error) throw new Error(`Supabase error: ${error.message}`)

    const have = new Set(data.map(t => t.file_path))
    const missing = seedTemplates.filter(t => !have.has(t.file_path))
    for (const t of missing) {
        const bytes = await readFile(join(process.cwd(), 'supabase/seed/templates', t.file_path))
        // upsert: the file may still be in the bucket if an earlier delete only removed the row
        const upload = await supabase.storage.from('templates').upload(t.file_path, bytes, {
            contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            upsert: true,
        })
        if (upload.error) throw new Error(`Storage error: ${upload.error.message}`)

        const { error } = await supabase.from('template_surat').insert({ ...t, created_by: 'admin' })
        if (error) throw new Error(`Supabase error: ${error.message}`)
    }
    return missing.length
}
