import { Suspense } from 'react'
import { PrintDocument } from './print-document'

export default function CetakPage() {
    return (
        <Suspense fallback={<p className="p-4">Menyiapkan dokumen...</p>}>
            <PrintDocument />
        </Suspense>
    )
}