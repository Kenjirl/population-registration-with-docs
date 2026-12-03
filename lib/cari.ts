// PostgREST .or() filter for a name/NIK search, or '' when nothing searchable is left.
// Shared by the list (/penduduk) and quick search (/api/cari) so both find the same rows.
export function searchFilter(q: string) {
    // shortcut: drops punctuation (e.g. the ' in Ma'ruf) so it can't break the filter syntax; fine for a demo
    const term = q.replace(/[^\p{L}\p{N} ]/gu, '').trim()
    // NIKs are shown in groups ("320101 120590 0001"), so a pasted NIK may contain spaces
    return term && `nama.ilike.*${term}*,nik.ilike.*${term.replace(/ /g, '')}*`
}
