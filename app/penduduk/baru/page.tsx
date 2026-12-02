import { savePenduduk } from '../actions'
import { PendudukForm } from '../form'

export default function TambahPage() {
    return (
        <main className="p-8">
            <h1 className="mb-4 text-2xl font-bold">Tambah Penduduk</h1>
            <PendudukForm action={savePenduduk.bind(null, null)} />
        </main>
    )
}