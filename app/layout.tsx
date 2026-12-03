import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { ActiveNav, LoginLink, Nav } from "@/components/nav";
import { ThemeButton, ThemeScript } from "@/components/theme";
import { QuickSearch } from "@/components/quick-search";
import { Toast } from "@/components/toast";
import { button } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { logoutAction } from "./login/actions";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s · SIKEP",
    default: "SIKEP",
  },
  description:
    "Sistem Informasi Kependudukan Desa: mencatat, mencari, dan mencetak surat keterangan penduduk. Proyek belajar dengan data fiktif.",
};

async function Account() {
  const admin = await isAdmin();
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="font-semibold">{admin ? "Admin" : "Tamu"}</p>
      {admin ? (
        <form action={logoutAction}>
          <button className={`${button()} px-3 text-sm`}>Keluar</button>
        </form>
      ) : (
        <LoginLink />
      )}
    </div>
  );
}

// isAdmin() reads cookies, so the account streams in; the fallback keeps the space without guessing who is logged in
const account = (
  <Suspense fallback={<div className="h-11" />}>
    <Account />
  </Suspense>
);

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-slate-100 text-slate-900 md:flex">
        <ThemeScript />
        <aside className="relative flex min-h-14 items-center justify-between border-b border-slate-200 bg-white px-4 print:hidden md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:flex-col md:items-stretch md:justify-start md:border-r md:border-b-0 md:px-3 md:py-4">
          <div className="flex items-center gap-1 md:justify-between">
            <Link href="/" className="flex min-h-11 items-center gap-2.5 font-semibold md:px-2">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-md bg-accent text-[13px] font-bold text-white">SK</span>
              SIKEP
            </Link>
            <ThemeButton />
          </div>
          <QuickSearch />
          {/* usePathname needs Suspense under cacheComponents; the fallback is the same nav, nothing active */}
          <Suspense fallback={<Nav account={account} />}>
            <ActiveNav account={account} />
          </Suspense>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1">{children}</div>

          <footer className="border-t border-slate-200 bg-white print:hidden">
            <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-slate-600 sm:px-6">
              © 2026 SIKEP - Data contoh, bukan data asli
            </p>
          </footer>
        </div>
        {/* useSearchParams needs Suspense under cacheComponents */}
        <Suspense>
          <Toast />
        </Suspense>
      </body>
    </html>
  );
}
