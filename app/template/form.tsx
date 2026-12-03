'use client'

import { useActionState, useState } from 'react'
import { button, Card, input } from '@/components/ui'
import { uploadTemplate } from './actions'

function checkFile(f: File, maxBytes: number) {
    if (!f.name.toLowerCase().endsWith('.docx')) return 'Berkas harus berformat .docx.'
    // Over the limit the request would be refused before the action runs, so stop it here with a clear message
    if (f.size > maxBytes) return 'Ukuran berkas paling besar 2 MB.'
    return ''
}

const formatSize = (b: number) => (b < 1024 * 1024 ? `${Math.ceil(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

export function UploadForm({ maxBytes }: { maxBytes: number }) {
    const [error, formAction, pending] = useActionState(uploadTemplate, '')
    const [file, setFile] = useState<File | null>(null)
    const [dragging, setDragging] = useState(false)

    const clientError = file ? checkFile(file, maxBytes) : ''
    // React resets the form after the action, which clears the file; the server error belongs to that cleared file
    const message = clientError || (!file && error)

    return (
        <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Unggah template</h2>
            <p className="mt-1 text-sm text-slate-600">Berkas .docx, paling besar 2 MB. Tag di dalamnya diperiksa saat diunggah.</p>
            <form action={formAction} onReset={() => setFile(null)} className="mt-4 space-y-4">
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
                    {/* The real input is stretched over the zone, so drop, click, Enter and screen readers all use it */}
                    <div className={`relative mt-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-slate-900 ${
                        message ? 'border-red-300 bg-red-50' : dragging ? 'border-slate-500 bg-slate-100' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}>
                        <input id="file" name="file" type="file" required aria-describedby="file-info"
                            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={(e) => {
                                const f = e.currentTarget.files?.[0] ?? null
                                setFile(f)
                                e.currentTarget.setCustomValidity(f ? checkFile(f, maxBytes) : '')
                            }}
                            onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDrop={() => setDragging(false)}
                            className="absolute inset-0 size-full cursor-pointer opacity-0" />
                        <div id="file-info" aria-live="polite">
                            {file ? (
                                <p><span className="font-medium break-all text-slate-900">{file.name}</span> <span className="text-slate-600">· {formatSize(file.size)}</span></p>
                            ) : (
                                <p className="text-slate-700"><span className="font-medium text-slate-900">Seret berkas .docx ke sini</span> atau klik untuk memilih</p>
                            )}
                            {/* the upload error repeats docxtemplater's message per broken tag, one per line */}
                            {message && (
                                <div className="mt-2 text-left text-red-900">
                                    <p className="font-medium">Template belum diunggah.</p>
                                    <p className="mt-0.5 whitespace-pre-wrap">{message}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {pending && <progress aria-label="Mengunggah template" className="h-1.5 w-full accent-slate-900" />}
                <button disabled={pending || !!clientError} className={button('primary')}>
                    {pending ? 'Mengunggah...' : 'Unggah'}
                </button>
            </form>
        </Card>
    )
}
