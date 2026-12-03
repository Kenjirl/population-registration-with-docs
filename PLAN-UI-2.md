# UI Plan 2 — Admin Login, Template Master, and the Rest

2026-12-03

## Goal

Build everything PLAN-UI.md left out (sidebar, login, pagination and sorting, charts, dark mode), plus a page to upload letter templates from the web.

There is one kind of login: **admin**. Nobody registers. Anyone who is not logged in is a **guest** and can still add, edit, delete and upload, but only data that guests created. Data and templates made by the admin show a red **by admin** pill, and only the admin can change or delete them.

## Admin account (decided 2026-12-03)

The admin's username and password live only in `.env.local` locally and in Vercel's environment variables in production, as `ADMIN_USERNAME` and `ADMIN_PASSWORD`. When someone logs in, the server compares what they typed with those two values. There's no user table. To change the password, edit the env var and redeploy.

## Rules

| Rule | Choice | Why |
| --- | --- | --- |
| Who is admin | Signed cookie `sikep_admin`, set after a correct login | No library needed: `node:crypto` signs it with `SESSION_SECRET` |
| Cookie | `httpOnly`, `secure` in production, `sameSite: 'lax'`, 8 hours | Page scripts can't read it, and it expires by itself |
| `created_by` | Set on the server from the session: `'admin'` or `'guest'`. Never read from the form. | Otherwise a guest could post `created_by=admin` |
| Who can change a row | Admin: every row. Guest: only `created_by = 'guest'` rows. | Same rule for residents and templates |
| Where it is enforced | In the server actions and API routes, every time | The app uses the secret key, which skips Supabase RLS, so the server code is the only guard. Hiding a button is not protection. |
| Edits keep the owner | When the admin edits a guest row, `created_by` stays `'guest'` | It records who created the row, not who changed it last |
| Pill | `by admin`: red, rounded-full (`border-red-200 bg-red-50 text-red-700`) | Guest rows get no pill |
| Session reads | `isAdmin()` reads `cookies()`, so UI that uses it sits inside `<Suspense>` | Required with `cacheComponents: true` (see `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`) |

## Database changes

Run these in the Supabase SQL editor (UI-9).

```sql
-- Residents: who created the row. Existing rows become guest rows.
alter table penduduk
  add column created_by text not null default 'guest'
  check (created_by in ('admin', 'guest'));

-- Templates: one row per file in the `templates` bucket
create table template_surat (
  id uuid primary key default gen_random_uuid(),
  nama text not null,                  -- shown in the picker, e.g. "Surat Keterangan Domisili"
  file_path text not null unique,      -- object name in the bucket, e.g. "3f2a....docx"
  created_by text not null default 'guest' check (created_by in ('admin', 'guest')),
  created_at timestamptz not null default now()
);

-- The template you already have becomes an admin template
insert into template_surat (nama, file_path, created_by)
values ('Surat Keterangan Domisili', 'surat-keterangan-domisili.docx', 'admin');
```

New entries for `.env.local`, and later for Vercel:

```
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<a long random password>
SESSION_SECRET=<32+ random characters: openssl rand -base64 32>
```

## Page map

```
/                      Landing: counts + charts
/penduduk              List: search, sort, pages, "by admin" pills
/penduduk/baru         Add (created_by from the session)
/penduduk/[id]/edit    Edit; read-only notice for a guest on an admin row
/penduduk/[id]/cetak   Print, with ?template=<id>
/template              Template master: list, upload, delete, tag list
/login                 Admin login
```

## Phases

Before any code: one mockup covering the sidebar, the login page, the list with pills, and the template page. Code starts after you approve it.

- [x] **UI-9: Database and env**

    Run the SQL above. Add the three env vars to `.env.local`. Add `created_by` to the `Penduduk` type in `app/penduduk/actions.ts`.

    Done when: every existing row shows `created_by = guest` in the dashboard, and `template_surat` has the domisili row.

- [x] **UI-10: Sidebar shell**

    Replace the top header in `app/layout.tsx` with a left sidebar: logo, Beranda, Data Penduduk, Template Surat, and at the bottom the login state ("Admin · Keluar" or "Tamu · Masuk admin"). On a phone, the sidebar becomes a top bar with a "Menu" button that opens the links. It stays hidden on paper (`print:hidden`). `components/nav.tsx` keeps its active-link logic and gets the third link.

    Done when: the sidebar shows on every page, the active link is marked, and at 375 px the menu opens and closes by keyboard.

- [x] **UI-11: Admin login**

    - `lib/auth.ts` (server-only):
        - `isAdmin()` reads and verifies the cookie.
        - `login(username, password)` compares both with `timingSafeEqual` and sets the signed cookie.
        - `logout()` deletes the cookie.
    - `/login`: username, password, and one error message ("Nama pengguna atau kata sandi salah."). After logging in, it redirects back to where you came from.
    - "Keluar" in the sidebar is a form that calls `logout`.

    Done when: a wrong password shows the error, a correct one shows "Admin" in the sidebar, and the session survives a reload but not "Keluar".

- [x] **UI-12: `created_by` on residents**

    - Saving: on insert, `created_by` comes from `isAdmin()`. Update and delete add `.eq('created_by', 'guest')` when the user isn't admin, and check that a row was really changed. If no row changed, they return "Data ini dibuat admin. Hanya admin yang bisa mengubah atau menghapusnya."
    - Display:
        - The list shows the red `by admin` pill next to the name.
        - For guests, Ubah is hidden on admin rows, while Unduh and Cetak stay.
        - A guest who opens an admin row's edit page sees the data read-only with the same notice, and no delete zone.

    Done when: as a guest you can edit and delete a guest row but not an admin row, even by posting to the action directly, and as admin you can do both.

- [ ] **UI-13: Template master**

    - `/template` lists `template_surat` rows: name, date, `by admin` pill, Unduh, and Hapus (same rule as residents).
    - Uploading:
        - A server action handles the upload. It accepts only `.docx` files of at most 2 MB, and it test-compiles the file with docxtemplater, so a broken tag is rejected at upload with the exact error instead of failing later at print time.
        - The file is stored as `<uuid>.docx`, so two uploads with the same file name can't overwrite each other.
        - The row gets `created_by` from the session.
    - Deleting removes the row and the file.
    - The page lists the tags a template can use: `{nik} {nama} {tempat_lahir} {tanggal_lahir} {jenis_kelamin} {agama} {pekerjaan} {alamat} {tanggal_surat}`.
    - Letter route: `/api/penduduk/[id]/surat?template=<id>` looks the template up by id in `template_surat`, never by a raw file name. Without `template`, it uses the oldest admin template.
    - Cetak and Unduh in the list become a small template picker.

    Done when: an uploaded template prints a resident, a template with `{nama` is rejected at upload, and a guest can't delete the domisili template.

- [ ] **UI-14: Pagination and sorting**

    - 20 rows per page, using `?page=` with `.range()` and `count: 'exact'`.
    - Sortable columns: Nama, NIK, Tanggal lahir and Dibuat, using `?sort=nama&dir=asc`. The column name is checked against that list before it reaches the query.
    - Column headers are links with `aria-sort`.
    - Paging and sorting keep the search, and a new search goes back to page 1.

    Done when: with 25+ rows you can page and sort, and a URL like `?sort=drop_table` falls back to the default sort.

- [ ] **UI-15: Charts on the landing page**

    Two bar charts made from plain `<div>`s, with no chart library: residents by agama and by age group (0–17, 18–59, 60+). Each bar has its number as text, and each chart has a short text summary for screen readers. They load inside `<Suspense>` with a skeleton, like the stat cards.

    Done when: the charts match the data, and adding a resident updates them.

- [ ] **UI-16: Dark mode**

    Follow the system setting (`prefers-color-scheme`); there's no toggle. Add `dark:` colours to the shared pieces in `components/ui.tsx`, the sidebar, and each page. The letter preview stays white paper, and printing is always light.

    Done when: every page reads well in dark mode, contrast checks pass, and printing still looks like before.

- [ ] **UI-17: Final check and deploy**

    Click through every page at 375 px and on desktop, in light and dark mode, and as both guest and admin. Tab through every page with the keyboard. Add `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SESSION_SECRET` in Vercel. Run `npm run build`, then push.

    Done when: the live site matches, and logging in works there.

## Risks

| Risk | What happens | Fallback |
| --- | --- | --- |
| Guests can still write | Anyone with the URL can add data and upload templates, including junk | That's the design you chose; admin data and templates are protected. Keep using fake data. |
| No login rate limit | Someone can keep guessing the password | Use a long random password. Add a rate limit before real use. |
| `SESSION_SECRET` leaks | Anyone can make an admin cookie | Keep it out of git and out of `NEXT_PUBLIC_`. To log everyone out, change the secret. |
| Charts count in JavaScript | Fine for hundreds of rows, slow for many thousands | Move the counts to a SQL view if the data grows |
| Dark mode touches every page | It's the biggest diff in the plan | It goes last, so a problem there blocks nothing else |

## Not in this plan

- Several admins, a user table, or changing the password from the app
- Guest accounts or sign-up
- Template versions, or tags that differ per template
- An audit log of who changed what
