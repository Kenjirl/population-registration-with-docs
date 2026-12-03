'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ADMIN_ONLY } from '@/components/ui'
import { isAdmin } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export type Penduduk = {
    id: string
    nik: string
    nama: string
    tempat_lahir: string | null
    tanggal_lahir: string | null
    jenis_kelamin: 'L' | 'P' | null
    alamat: string | null
    agama: string | null
    pekerjaan: string | null
    created_by: 'admin' | 'guest'
}

export type FormState = {
    error: string
    values?: Record<string, string | null>
}

const FIELDS = ['nik', 'nama', 'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin', 'alamat', 'agama', 'pekerjaan']

export async function savePenduduk(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
    // Empty inputs become null so the database stores "no value", not ""
    const values: Record<string, string | null> = {}
    for (const field of FIELDS) {
        const v = String(formData.get(field) ?? '').trim()
        values[field] = v === '' ? null : v
    }

    // The browser checks these too, but anyone can POST to an action directly
    if (!values.nik || !/^[0-9]{16}$/.test(values.nik)) return { error: 'NIK harus 16 digit angka.', values }
    if (!values.nama) return { error: 'Nama wajib diisi.', values }
    if (values.jenis_kelamin && !['L', 'P'].includes(values.jenis_kelamin)) {
        return { error: 'Jenis kelamin harus L atau P.', values }
    }

    const admin = await isAdmin()
    let error, changed = true
    if (id) {
        // Guests may only touch guest rows; created_by is never updated, so the owner stays
        let query = supabase.from('penduduk').update(values).eq('id', id)
        if (!admin) query = query.eq('created_by', 'guest')
        const res = await query.select('id')
        error = res.error
        changed = (res.data?.length ?? 0) > 0
    } else {
        // created_by comes from the session, never from the form
        error = (await supabase.from('penduduk').insert({ ...values, created_by: admin ? 'admin' : 'guest' })).error
    }

    if (!error && !changed) return { error: ADMIN_ONLY, values }
    if (error) {
        // 23505 = Postgres "unique violation": this NIK already exists
        return { error: error.code === '23505' ? 'NIK sudah terdaftar.' : error.message, values }
    }

    revalidatePath('/penduduk')
    redirect('/penduduk?pesan=disimpan')
}

export async function deletePenduduk(id: string): Promise<string> {
    let query = supabase.from('penduduk').delete().eq('id', id)
    if (!(await isAdmin())) query = query.eq('created_by', 'guest')
    const { data, error } = await query.select('id')
    if (error) return error.message
    // Only reachable from a stale page or a direct post: guests never see the delete button on admin rows
    if (data.length === 0) return ADMIN_ONLY

    revalidatePath('/penduduk')
    redirect('/penduduk?pesan=dihapus')
}