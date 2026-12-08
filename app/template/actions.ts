'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ADMIN_ONLY } from '@/components/ui'
import { isAdmin } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { compileTemplate, MAX_BYTES, templateError } from '@/lib/surat'

export async function uploadTemplate(_prev: string, formData: FormData): Promise<string> {
    const nama = String(formData.get('nama') ?? '').trim()
    const file = formData.get('file')

    // The browser checks these too, but anyone can POST to an action directly
    if (!nama) return 'Nama template wajib diisi.'
    if (nama.length > 120) return 'Nama template paling panjang 120 karakter.'
    if (!(file instanceof File) || file.size === 0) return 'Pilih berkas .docx.'
    if (!file.name.toLowerCase().endsWith('.docx')) return 'Berkas harus berformat .docx.'
    if (file.size > MAX_BYTES) return 'Ukuran berkas paling besar 2 MB.'

    // The print menu lists templates by name, so two with the same name can't be told apart.
    // ilike without wildcards = equal ignoring case; % and _ in the name are escaped so they match literally.
    const { data: same, error: lookupError } = await supabase.from('template_surat')
        .select('id').ilike('nama', nama.replace(/[\\%_]/g, '\\$&')).limit(1)
    if (lookupError) return lookupError.message
    if (same.length) return 'Nama template sudah dipakai. Pakai nama lain.'

    // Compile now, so a broken tag shows up here instead of when someone prints a letter
    const bytes = await file.arrayBuffer()
    try {
        compileTemplate(bytes)
    } catch (e) {
        return `Template bermasalah:\n${templateError(e)}`
    }

    // A fresh name per upload: two files called "surat.docx" can't overwrite each other
    const filePath = `${randomUUID()}.docx`
    const { error: uploadError } = await supabase.storage.from('templates').upload(filePath, bytes, {
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    if (uploadError) return `Berkas tidak bisa diunggah: ${uploadError.message}`

    // created_by comes from the session, never from the form
    const { error } = await supabase.from('template_surat')
        .insert({ nama, file_path: filePath, created_by: (await isAdmin()) ? 'admin' : 'guest' })
    if (error) {
        await supabase.storage.from('templates').remove([filePath]) // don't leave a file no row points to
        return error.message
    }

    revalidatePath('/template')
    revalidatePath('/penduduk')
    redirect('/template?pesan=template-diunggah')
}

export async function deleteTemplate(id: string): Promise<string> {
    let query = supabase.from('template_surat').delete().eq('id', id)
    if (!(await isAdmin())) query = query.eq('created_by', 'guest')
    const { data, error } = await query.select('file_path')
    if (error) return error.message
    if (data.length === 0) return ADMIN_ONLY

    // shortcut: if this fails the row is already gone and the file stays in the bucket; clean up by hand in Supabase if it ever matters
    await supabase.storage.from('templates').remove([data[0].file_path])

    revalidatePath('/template')
    revalidatePath('/penduduk')
    redirect('/template?pesan=template-dihapus')
}
