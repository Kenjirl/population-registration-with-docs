import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PrintDocument } from './print-document'

export const metadata: Metadata = { title: 'Cetak Surat' }

export default function CetakPage() {
    return (
        <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-6 text-slate-700 sm:px-6 sm:py-8">Menyiapkan surat...</p>}>
            <PrintDocument />
        </Suspense>
    )
}