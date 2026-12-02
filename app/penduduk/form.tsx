'use client'

import Link from 'next/link'
import { useActionState, type ReactNode } from 'react'
import { button, Card, input } from '@/components/ui'
import type { FormState, Penduduk } from './actions'

type Props = {
    action: (prev: FormState, formData: FormData) => Promise<FormState>
    penduduk?: Penduduk
}

function Field({ label, htmlFor, required, hint, className = '', children }: {
    label: string
    htmlFor: string
    required?: boolean
    hint?: string
    className?: string
    children: ReactNode
}) {
    return (
        <div className={className}>
            <label htmlFor={htmlFor} className="text-sm font-medium text-slate-800">
                {label}
                {required && <span className="text-red-700" aria-hidden="true"> *</span>}
            </label>
            <div className="mt-1.5">{children}</div>
            {hint && <p id={`${htmlFor}-hint`} className="mt-1 text-[13px] text-slate-600">{hint}</p>}
        </div>
    )
}

export function PendudukForm({ action, penduduk }: Props) {
    const [state, formAction, pending] = useActionState(action, { error: '' })

    // After a failed save, show what the user typed instead of the original data
    const value = (field: keyof Penduduk) => state.values?.[field] ?? penduduk?.[field] ?? ''

    return (
        <form action={formAction} className="space-y-4">
            {state.error && (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-900">
                    <p className="font-medium">Data belum disimpan.</p>
                    <p className="mt-0.5 text-sm">{state.error}</p>
                </div>
            )}
            <p className="text-sm text-slate-600">Kolom bertanda <span className="text-red-700">*</span> wajib diisi.</p>

            <Card className="p-5 sm:p-6">
                <h2 className="mb-4 font-semibold">Identitas</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="NIK" htmlFor="nik" required hint="16 digit angka, sesuai KTP." className="sm:col-span-2">
                        <input id="nik" name="nik" defaultValue={value('nik')} required inputMode="numeric"
                            pattern="[0-9]{16}" maxLength={16} title="16 digit angka" aria-describedby="nik-hint"
                            autoComplete="off" className={`${input} font-mono tabular-nums sm:max-w-xs`} />
                    </Field>
                    <Field label="Nama" htmlFor="nama" required className="sm:col-span-2">
                        <input id="nama" name="nama" defaultValue={value('nama')} required autoComplete="off" className={input} />
                    </Field>
                    <Field label="Tempat lahir" htmlFor="tempat_lahir">
                        <input id="tempat_lahir" name="tempat_lahir" defaultValue={value('tempat_lahir')} className={input} />
                    </Field>
                    <Field label="Tanggal lahir" htmlFor="tanggal_lahir">
                        <input id="tanggal_lahir" type="date" name="tanggal_lahir" defaultValue={value('tanggal_lahir')} className={input} />
                    </Field>
                    <Field label="Jenis kelamin" htmlFor="jenis_kelamin">
                        <select id="jenis_kelamin" name="jenis_kelamin" defaultValue={value('jenis_kelamin')} className={input}>
                            <option value="">Belum diisi</option>
                            <option value="L">Laki-laki</option>
                            <option value="P">Perempuan</option>
                        </select>
                    </Field>
                </div>
            </Card>

            <Card className="p-5 sm:p-6">
                <h2 className="mb-4 font-semibold">Lainnya</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Agama" htmlFor="agama">
                        <input id="agama" name="agama" defaultValue={value('agama')} className={input} />
                    </Field>
                    <Field label="Pekerjaan" htmlFor="pekerjaan">
                        <input id="pekerjaan" name="pekerjaan" defaultValue={value('pekerjaan')} className={input} />
                    </Field>
                    <Field label="Alamat" htmlFor="alamat" className="sm:col-span-2">
                        <textarea id="alamat" name="alamat" defaultValue={value('alamat')} rows={2} className={input} />
                    </Field>
                </div>
            </Card>

            <div className="flex flex-wrap gap-3">
                <button disabled={pending} className={button('primary')}>
                    {pending ? 'Menyimpan...' : 'Simpan'}
                </button>
                <Link href="/penduduk" className={button()}>Batal</Link>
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
                className={button('danger')}
            >
                Hapus data
            </button>
        </form>
    )
}