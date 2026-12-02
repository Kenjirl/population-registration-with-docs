import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { ActiveNav, NavLinks } from "@/components/nav";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-100 text-slate-900">
        <header className="border-b border-slate-200 bg-white print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
            <Link href="/" className="flex min-h-14 items-center gap-2.5 font-semibold">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-md bg-accent text-[13px] font-bold text-white">SK</span>
              SIKEP
            </Link>
            {/* usePathname needs Suspense under cacheComponents; the fallback is the same links, none active */}
            <Suspense fallback={<NavLinks />}>
              <ActiveNav />
            </Suspense>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-slate-200 bg-white print:hidden">
          <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-slate-600 sm:px-6">
            © 2026 SIKEP - Data contoh, bukan data asli
          </p>
        </footer>
      </body>
    </html>
  );
}
