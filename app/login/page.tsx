import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from './form'

export const metadata: Metadata = { title: 'Masuk admin' }

async function Form({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
    const { next } = await searchParams
    return <LoginForm next={typeof next === 'string' ? next : undefined} />
}

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
    return (
        <main className="flex justify-center px-4 py-12 sm:px-6 sm:py-24">
            <div className="w-full max-w-100">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-[26px]">Masuk sebagai admin</h1>
                <p className="mt-1.5 mb-6 text-slate-600">
                    Admin bisa mengubah semua data dan template. Tanpa masuk, Anda tetap bisa mengelola data tamu.
                </p>
                {/* searchParams is request data; the fallback is the same form, returning to Beranda */}
                <Suspense fallback={<LoginForm />}>
                    <Form searchParams={searchParams} />
                </Suspense>
                <p className="mt-4 text-sm text-slate-600">Setelah masuk, Anda kembali ke halaman sebelumnya.</p>
            </div>
        </main>
    )
}
