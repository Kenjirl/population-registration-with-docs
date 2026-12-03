import { searchFilter } from '@/lib/cari'
import { supabase } from '@/lib/supabase'

// Quick search (⌘K): at most 8 residents whose nama or NIK matches ?q=
export async function GET(req: Request) {
    const search = searchFilter(new URL(req.url).searchParams.get('q') ?? '')
    if (!search) return Response.json([])

    const { data, error } = await supabase.from('penduduk')
        .select('id, nama, nik, created_by')
        .or(search)
        .order('nama')
        .limit(8)
    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json(data)
}
