# Population Registration App — Build Plan

2026-12-02

## Goal and stack

We build a small web app that stores resident (penduduk) records and fills a Word template with one resident's data, ready to download or print.

| Part | Choice | Why |
| --- | --- | --- |
| Web + API | Next.js (App Router, TypeScript) | One JS project for pages and API routes; deploys to Vercel with no config |
| Hosting | Vercel (Hobby, free) | Free tier includes 1 cron job per day, enough for keep-alive |
| Database | Supabase Postgres | Free tier, simple JS client |
| Template storage | Supabase Storage, bucket `templates` | Upload `.docx` once, reuse it |
| Fill template | `docxtemplater` + `pizzip` | Replaces `{nama}`-style tags in a `.docx`; pure JS |
| Print | `docx-preview` + `window.print()` | Renders the filled `.docx` in the browser; no server PDF needed |

The app has no login, so it is for learning only and must use fake data, not real resident data.

## Prerequisites

Set these up before Phase 1. Accounts are yours to create; Claude never handles your passwords or keys.

- [ ] Node.js 20 or newer installed (`node -v`)
- [ ] Git installed, plus a GitHub account (Vercel deploys from a GitHub repo)
- [ ] Supabase account and one new project (note its region and database password)
- [ ] Vercel account linked to GitHub
- [ ] Microsoft Word or LibreOffice, to write the `.docx` template

## Data model

One table and one storage bucket are enough. Column names match the template tags, so `{nama}` in Word maps straight to column `nama`.

| Column | Type | Rule |
| --- | --- | --- |
| `id` | `uuid` | Primary key, default `gen_random_uuid()` |
| `nik` | `text` | Required, unique, 16 digits |
| `nama` | `text` | Required |
| `tempat_lahir` | `text` | |
| `tanggal_lahir` | `date` | |
| `jenis_kelamin` | `text` | `L` or `P` |
| `alamat` | `text` | |
| `agama` | `text` | |
| `pekerjaan` | `text` | |
| `created_at` | `timestamptz` | Default `now()` |

Storage: a private bucket `templates`, holding files such as `surat_keterangan.docx`. Only the server reads it, using the service role key.

## Phases

We work through these in order, one phase per session. Each phase ends with a check you can see in the browser; tick it when it passes.

- [ ] **Phase 1: Scaffold the app**
  Run `npx create-next-app@latest` in this folder (TypeScript, App Router, Tailwind). Init git and push to a new GitHub repo.
  Done when: `npm run dev` shows the starter page at `http://localhost:3000`.

- [ ] **Phase 2: Connect Supabase**
  Create the `penduduk` table and the `templates` bucket in the Supabase dashboard. Put the project URL and keys in `.env.local` (never committed). Add `@supabase/supabase-js` and one server-side client file.
  Done when: a test page lists rows you inserted by hand in the dashboard.

- [ ] **Phase 3: Resident CRUD**
  Pages: list with search by name or NIK, create form, edit form, delete button. Use Server Actions; validate NIK (16 digits, unique) on the server.
  Done when: you can add, edit and delete a resident from the browser.

- [ ] **Phase 4: Make the template**
  Write `surat_keterangan.docx` in Word with tags like `{nama}`, `{nik}`, `{alamat}`. Type each tag in one go, so Word keeps it in one piece. Upload it to the `templates` bucket from the dashboard.
  Done when: the file shows in the bucket.

- [ ] **Phase 5: Generate the document**
  API route `GET /api/penduduk/[id]/surat`: fetch the resident, download the template, fill it with `docxtemplater`, return it as a `.docx` attachment. Add a Download button on the resident page.
  Done when: the downloaded file opens in Word with the resident's data filled in.

- [ ] **Phase 6: Print preview**
  A Print button fetches the same route, renders it with `docx-preview`, then calls `window.print()`.
  Done when: the print dialog shows the filled letter.

- [ ] **Phase 7: Keep-alive cron**
  Add `/api/keepalive` and `vercel.json` (see the next section).
  Done when: calling the route locally returns 200.

- [ ] **Phase 8: Deploy**
  Import the GitHub repo in Vercel, add the same env vars plus `CRON_SECRET`, deploy.
  Done when: the live URL does Phases 3, 5 and 6, and the cron shows a successful run in the Vercel dashboard the next day.

## Keep-alive cron

A Vercel cron runs one cheap Supabase query once a day, so the free Supabase project never reaches its inactivity pause (about 7 days). Vercel itself does not pause idle projects.

```json
{ "crons": [{ "path": "/api/keepalive", "schedule": "0 3 * * *" }] }
```

- The route runs `select id from penduduk limit 1` and returns 200.
- It rejects any request whose `Authorization` header is not `Bearer <CRON_SECRET>`. Vercel sends that header itself when `CRON_SECRET` is set.
- On the Hobby plan, the run time can drift within the hour. The schedule is in UTC, so `0 3 * * *` is 10:00 WIB.
- Crons run only on the production deployment, not in `npm run dev`.

## Out of scope and risks

Not in v1: login and roles, uploading templates from the app (we use the Supabase dashboard), server-side PDF export (it needs LibreOffice, which does not run on Vercel), and multiple templates.

| Risk | What happens | Fallback |
| --- | --- | --- |
| No login | Anyone with the URL can read and change data | Use fake data only; add Supabase Auth before any real use |
| Word splits a tag | `{nama}` is stored in pieces and is not replaced | Retype the tag in one go, or paste it as plain text |
| Print looks different from Word | `docx-preview` is close to Word but not exact | Download the `.docx` and print from Word |
| Supabase or Vercel changes the free-tier rules | The keep-alive may no longer be enough | Recheck both pricing pages before deploying |
| Service role key leaks | Full database access for anyone who has it | Use it only in server code, never in a `NEXT_PUBLIC_` variable |
