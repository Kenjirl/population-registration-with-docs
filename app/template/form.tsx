'use client'

import { useActionState } from 'react'
import { button, Card, input } from '@/components/ui'
import { uploadTemplate } from './actions'

export function UploadForm({ maxBytes }: { maxBytes: number }) {
    const [error, formAction, pending] = useActionState(uploadTemplate, '')

    return (
        <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Unggah template</h2>
            <p className="mt-1 text-sm text-slate-600">Berkas .docx, paling besar 2 MB. Tag di dalamnya diperiksa saat diunggah.</p>
            {/* the upload error repeats docxtemplater's message per broken tag, one per line */}
            {error && (
                <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-900">
                    <p className="font-medium">Template belum diunggah.</p>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm">{error}</p>
                </div>
            )}
            <form action={formAction} className="mt-4 space-y-4">
                <div>
                    <label htmlFor="nama" className="text-sm font-medium text-slate-800">
                        Nama template<span className="text-red-700" aria-hidden="true"> *</span>
                    </label>
                    <input id="nama" name="nama" required maxLength={120} placeholder="Surat Keterangan Usaha"
                        autoComplete="off" className={`${input} mt-1.5`} />
                </div>
                <div>
                    <label htmlFor="file" className="text-sm font-medium text-slate-800">
                        Berkas<span className="text-red-700" aria-hidden="true"> *</span>
                    </label>
                    <input id="file" name="file" type="file" required
                        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        // Over the limit the request would be refused before the action runs, so stop it here with a clear message
                        onChange={(e) => {
                            const f = e.currentTarget.files?.[0]
                            e.currentTarget.setCustomValidity(f && f.size > maxBytes ? 'Ukuran berkas paling besar 2 MB.' : '')
                        }}
                        className={`${input} mt-1.5 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:font-medium file:text-slate-800`} />
                </div>
                <button disabled={pending} className={button('primary')}>
                    {pending ? 'Mengunggah...' : 'Unggah'}
                </button>
            </form>
        </Card>
    )
}
