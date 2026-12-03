'use client'

import Link from 'next/link'
import { useActionState, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { ADMIN_ONLY, AdminPill, button, Card, input, PageHeader } from '@/components/ui'
import type { FormState, Penduduk } from './actions'

type Props = {
    action: (prev: FormState, formData: FormData) => Promise<FormState>
    penduduk?: Penduduk
    locked?: boolean // admin row seen by a guest: show the data read-only
    header: Pick<Parameters<typeof PageHeader>[0], 'crumbs' | 'title'>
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

export function PendudukForm({ action, penduduk, locked, header }: Props) {
    const [state, formAction, pending] = useActionState(action, { error: '' })

    // After a failed save, show what the user typed instead of the original data
    const value = (field: keyof Penduduk) => state.values?.[field] ?? penduduk?.[field] ?? ''

    return (
        // The page header lives inside the form so its Simpan button submits it and can show the pending state
        <form action={formAction}>
            <PageHeader {...header} actions={<>
                {!locked && (
                    <button disabled={pending} className={button('primary')}>
                        {pending ? 'Menyimpan...' : 'Simpan'}
                    </button>
                )}
                <Link href="/penduduk" className={button()}>{locked ? 'Kembali' : 'Batal'}</Link>
            </>} />
            <div className="space-y-4">
                {penduduk?.created_by === 'admin' && <p><AdminPill /></p>}
                {state.error && (
                    <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-900">
                        <p className="font-medium">Data belum disimpan.</p>
                        <p className="mt-0.5 text-sm">{state.error}</p>
                    </div>
                )}
                {locked ? (
                    <p className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800">{ADMIN_ONLY}</p>
                ) : (
                    <p className="text-sm text-slate-600">Kolom bertanda <span className="text-red-700">*</span> wajib diisi.</p>
                )}

                {/* min-w-0: a fieldset defaults to min-content width, which would stop the grid from shrinking on phones */}
                <fieldset disabled={locked} className="grid min-w-0 gap-4 lg:grid-cols-2">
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
                </fieldset>
            </div>
        </form>
    )
}

// Native modal <dialog>: traps focus, closes on Escape, and returns focus to "Hapus data" when it closes
export function DeleteButton({ action, nama, label = 'Hapus data', className = '' }: {
    action: (prev: string) => Promise<string>
    nama: string
    label?: ReactNode
    className?: string
}) {
    const [error, formAction, pending] = useActionState(action, '')
    const dialog = useRef<HTMLDialogElement>(null)
    const titleId = useId() // several delete buttons can share a page (template list)
    // Deleting redirects to the list while this page stays mounted but hidden: an open modal would make the list inert
    useLayoutEffect(() => () => dialog.current?.close(), [])
    return (
        <>
            <button type="button" onClick={() => dialog.current?.showModal()} className={`${button('danger')} ${className}`}>
                {label}
            </button>
            {/* m-auto: Tailwind's reset removes the margin that centres a modal dialog */}
            <dialog ref={dialog} aria-labelledby={titleId}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-black/50">
                <h2 id={titleId} className="text-lg font-semibold">Hapus {nama}?</h2>
                <p className="mt-2 text-slate-700">Data yang dihapus tidak bisa dikembalikan.</p>
                {error && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900">{error}</p>}
                <form action={formAction} className="mt-6 flex flex-wrap justify-end gap-3">
                    {/* autoFocus: Enter right after opening cancels instead of deleting */}
                    <button type="button" autoFocus onClick={() => dialog.current?.close()} className={button()}>Batal</button>
                    <button disabled={pending} className={button('dangerSolid')}>
                        {pending ? 'Menghapus...' : 'Ya, hapus'}
                    </button>
                </form>
            </dialog>
        </>
    )
}
