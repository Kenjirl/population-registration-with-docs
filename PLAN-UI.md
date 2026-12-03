# UI Plan — Make It Look Like an Information System

2026-12-02

## Goal

Turn the working CRUD into something that looks like a real government-style information system: a proper landing page instead of the Next.js starter, one shared header and footer, and consistent styling on every page. No new features except a homepage with resident counts and a confirmation message after saving or deleting.

Working name: **SIKEP — Sistem Informasi Kependudukan, Desa Contoh**. Change it if you like, but keep it clearly fictional.

## Design rules

These apply to every page, so the whole app looks like one system.

| Rule | Choice | Why |
| --- | --- | --- |
| Theme | Light only | Admin tools are read for hours on office screens; one theme is half the work. Remove the dark-mode block from `globals.css`. |
| Colour | Neutral greys (`slate`) + one accent (`teal-700`) | One accent makes the main button obvious. Red only for delete and errors. |
| Font | Geist (already loaded) | `globals.css` currently overrides it with Arial; remove that line. |
| Language | Indonesian everywhere, `lang="id"` | Screen readers and spell-check pick the right language. |
| Layout | Content width `max-w-6xl`, white cards on a light grey page | Gives the "dashboard" look without a sidebar. |
| Buttons | 3 kinds: primary (teal), secondary (outline), danger (red outline) | Same look in every page. |
| Focus | Visible focus ring on every input, button and link | Keyboard users must see where they are. |
| Icons | None (text labels) | Avoids adding an icon library for a handful of buttons. |

## Page map

```
/                      Landing: what the system is, live counts, quick actions
/penduduk              Data list: search, table, row actions, success message
/penduduk/baru         Form: add resident
/penduduk/[id]/edit    Form: edit resident + "danger zone" delete
/penduduk/[id]/cetak   Print view (toolbar restyled only)
any wrong URL          Styled 404 page
```

Every page except the print view shares this frame:

```
┌──────────────────────────────────────────────────────────────┐
│ [SK] SIKEP · Desa Contoh          Beranda   Data Penduduk    │  header (active link highlighted)
├──────────────────────────────────────────────────────────────┤
│ Beranda / Data Penduduk                                      │  breadcrumb
│ Data Penduduk                              [+ Tambah]        │  page header: title, description, actions
│ Kelola data penduduk Desa Contoh.                            │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ page content in a white card                             │ │
│ └──────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────┤
│ © 2026 SIKEP · Data contoh, bukan data asli                  │  footer
└──────────────────────────────────────────────────────────────┘
```

## Phases

Same rhythm as before: one phase at a time, you write the code, check it in the browser, commit, push.

- [x] **UI-1: Foundations**

    In `app/layout.tsx`: `lang="id"`, a metadata title template (`%s · SIKEP`) and a real description. In `globals.css`: remove the Arial line and the dark-mode block, and add the accent colour as a Tailwind theme token. Replace the favicon with a simple `app/icon.svg`. Delete the unused starter images in `public/` (`next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`).

    Done when: the browser tab shows "SIKEP" and its icon, and text is in Geist, not Arial.

- [x] **UI-2: App shell**

    A header component with the system name and two nav links; the active link is highlighted (needs `usePathname`, so this one small part is a Client Component). A footer with the "data contoh" notice. Both go in `app/layout.tsx` so every page gets them; the print page hides them with `print:hidden`.

    Done when: header and footer appear on every page, and the active link changes as you navigate.

- [x] **UI-3: Shared pieces**

    One file, `components/ui.tsx`, with only what the pages repeat: button styles (primary, secondary, danger, for both `<button>` and `<Link>`), `Card`, `PageHeader` (breadcrumb, title, description, action buttons) and `Badge`.

    Done when: the existing list page uses `PageHeader` and `Card` and still works.

- [x] **UI-4: Landing page**

    Replace `app/page.tsx` entirely. Sections: a hero (system name, one-line purpose, buttons "Lihat Data Penduduk" and "Tambah Penduduk"); three stat cards (Total penduduk, Laki-laki, Perempuan) read live from Supabase with `count: 'exact', head: true` queries, inside `<Suspense>` with grey skeleton placeholders while loading; a short "Tentang sistem ini" note saying it is a learning project with fictional data.

    Done when: `/` shows the right counts, and adding a resident then going back to `/` shows the count go up by one.

- [x] **UI-5: Data list page**

    Page header with a "Tambah" button. A toolbar with the search box, a "Reset" link when a search is active, and "N data ditemukan". Table: styled header row, row hover, NIK in monospace, gender as a badge, actions (Ubah, Unduh, Cetak) aligned right. A proper empty state ("Belum ada data" with a Tambah button, or "Tidak ada hasil untuk …" when searching). Skeleton rows instead of "Memuat data...". On a phone, the table scrolls sideways inside its card instead of breaking the page.

    After saving or deleting, the actions redirect to `/penduduk?pesan=disimpan` or `?pesan=dihapus`, and the list shows a green message with `role="status"` so screen readers announce it.

    Done when: the list looks finished at 375 px and desktop widths, and a save or delete shows the message.

- [x] **UI-6: Forms**

    Breadcrumb and page header on the add and edit pages. Fields in a two-column grid on desktop (one column on a phone), grouped as "Identitas" (NIK, nama, tempat/tanggal lahir, jenis kelamin) and "Lainnya" (agama, pekerjaan, alamat full width). Required fields marked with `*`, a hint under NIK ("16 digit angka"), clear focus rings, errors in a red alert box at the top. Buttons at the bottom: Simpan (primary), Batal (secondary). On the edit page, the delete button moves into a separate "Zona berbahaya" card with one sentence explaining that deletion cannot be undone.

    Done when: you can fill in the whole form using only the keyboard, and errors are easy to spot.

- [x] **UI-7: Print toolbar and 404**

    Restyle the print page's toolbar with the shared buttons (still hidden on paper). Add `app/not-found.tsx` in the same frame, with a link back to Data Penduduk.

    Done when: `/penduduk/salah/edit` shows the styled 404, and printing still shows only the letter.

- [x] **UI-8: Final check and deploy**

    Click through every page at phone width (375 px) and desktop. Tab through every page with the keyboard. Check text contrast on the grey backgrounds. Run `npm run build`, then push.

    Done when: the live Vercel site matches, and nothing from the Next.js starter is left.

## Not in this plan

- Dark mode
- Pagination and column sorting (fine while the data is small; add pagination past about 100 rows)
- A sidebar layout (with only one data page, a top header is enough)
- Charts on the landing page
- Login (still the first thing to add before using real data)
