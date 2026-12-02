'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import type { FormState, Penduduk } from './actions'

type Props = {
    action: (prev: FormState, formData: FormData) => Promise<FormState>
    penduduk?: Penduduk
}

const inputClass = 'w-full rounded border border-gray-300 px-3 py-2'

export function PendudukForm({ action, penduduk }: Props) {
    const [state, formAction, pending] = useActionState(action, { error: '' })

    // After a failed save, show what the user typed instead of the original data
    const value = (field: keyof Penduduk) => state.values?.[field] ?? penduduk?.[field] ?? ''

    return (
        <form action={formAction} className="max-w-lg space-y-4">
            <label className="block">
                NIK
                <input name="nik" defaultValue={value('nik')} required inputMode="numeric"
                    pattern="[0-9]{16}" maxLength={16} title="16 digit angka" className={inputClass} />
            </label>
            <label className="block">
                Nama
                <input name="nama" defaultValue={value('nama')} required className={inputClass} />
            </label>
            <label className="block">
                Tempat lahir
                <input name="tempat_lahir" defaultValue={value('tempat_lahir')} className={inputClass} />
            </label>
            <label className="block">
                Tanggal lahir
                <input type="date" name="tanggal_lahir" defaultValue={value('tanggal_lahir')} className={inputClass} />
            </label>
            <label className="block">
                Jenis kelamin
                <select name="jenis_kelamin" defaultValue={value('jenis_kelamin')} className={inputClass}>
                    <option value="">-</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                </select>
            </label>
            <label className="block">
                Alamat
                <textarea name="alamat" defaultValue={value('alamat')} rows={2} className={inputClass} />
            </label>
            <label className="block">
                Agama
                <input name="agama" defaultValue={value('agama')} className={inputClass} />
            </label>
            <label className="block">
                Pekerjaan
                <input name="pekerjaan" defaultValue={value('pekerjaan')} className={inputClass} />
            </label>

            {state.error && <p role="alert" className="text-red-600">{state.error}</p>}

            <div className="flex gap-3">
                <button disabled={pending} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
                    {pending ? 'Menyimpan...' : 'Simpan'}
                </button>
                <Link href="/penduduk" className="px-4 py-2">Batal</Link>
            </div>
        </form>
    )
}

export function DeleteButton({ action }: { action: () => Promise<void> }) {
    return (
        <form action={action}>
            <button
                onClick={(e) => {
                    if (!confirm('Hapus data ini? Tindakan ini tidak bisa dibatalkan.')) e.preventDefault()
                }}
                className="rounded border border-red-600 px-4 py-2 text-red-600"
            >
                Hapus
            </button>
        </form>
    )
}