'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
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

    const { error } = id
        ? await supabase.from('penduduk').update(values).eq('id', id)
        : await supabase.from('penduduk').insert(values)

    if (error) {
        // 23505 = Postgres "unique violation": this NIK already exists
        return { error: error.code === '23505' ? 'NIK sudah terdaftar.' : error.message, values }
    }

    revalidatePath('/penduduk')
    redirect('/penduduk?pesan=disimpan')
}

export async function deletePenduduk(id: string) {
    const { error } = await supabase.from('penduduk').delete().eq('id', id)
    if (error) throw new Error(error.message)

    revalidatePath('/penduduk')
    redirect('/penduduk?pesan=dihapus')
}