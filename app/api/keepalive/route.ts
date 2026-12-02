import { supabase } from '@/lib/supabase'

export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET
    // Without the !secret check, a missing env var would make "Bearer undefined" a valid password
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
        return new Response('Unauthorized', { status: 401 })
    }

    const { error } = await supabase.from('penduduk').select('id').limit(1)
    if (error) return new Response(`Supabase error: ${error.message}`, { status: 500 })

    return new Response('ok')
}