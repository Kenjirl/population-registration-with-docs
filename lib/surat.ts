import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'

export const MAX_BYTES = 2 * 1024 * 1024 // upload limit; next.config.ts allows a little more for the form's own bytes

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The tags a template can use; the letter route fills each one from the resident
export const TAGS = ['nik', 'nama', 'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin', 'agama', 'pekerjaan', 'alamat', 'tanggal_surat']

// Throws on a file that isn't a .docx or on a broken tag (e.g. "{nama" with no closing brace)
export function compileTemplate(file: ArrayBuffer) {
    return new Docxtemplater(new PizZip(file), {
        paragraphLoop: true,
        linebreaks: true, // a newline in alamat becomes a line break in Word
        nullGetter: () => '', // empty column -> empty text, not "undefined"
    })
}

type TemplateError = { message: string; properties?: { explanation?: string; errors?: TemplateError[] } }

// docxtemplater lists every broken tag; anything else means the zip itself couldn't be read
export function templateError(e: unknown) {
    const err = e as TemplateError
    if (!err?.properties) return 'Berkas ini bukan dokumen Word (.docx) yang valid.'
    return (err.properties.errors ?? [err]).map((d) => d.properties?.explanation ?? d.message).join('\n')
}
