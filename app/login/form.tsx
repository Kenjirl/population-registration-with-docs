'use client'

import { useActionState } from 'react'
import { button, Card, input } from '@/components/ui'
import { loginAction } from './actions'

export function LoginForm({ next }: { next?: string }) {
    const [state, formAction, pending] = useActionState(loginAction, { error: '' })

    return (
        <form action={formAction}>
            <Card className="flex flex-col gap-4 p-6">
                {state.error && (
                    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                        {state.error}
                    </p>
                )}
                <input type="hidden" name="next" value={next ?? '/'} />
                <div>
                    <label htmlFor="username" className="mb-1.5 block font-medium">Nama pengguna</label>
                    <input id="username" name="username" required autoComplete="username" className={input} />
                </div>
                <div>
                    <label htmlFor="password" className="mb-1.5 block font-medium">Kata sandi</label>
                    <input id="password" name="password" type="password" required autoComplete="current-password" className={input} />
                </div>
                <button disabled={pending} className={button('primary')}>
                    {pending ? 'Memeriksa...' : 'Masuk'}
                </button>
            </Card>
        </form>
    )
}
