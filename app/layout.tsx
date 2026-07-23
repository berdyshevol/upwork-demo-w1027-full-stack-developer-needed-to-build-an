import type { Metadata } from "next";
import Link from "next/link";
import { program } from "@/lib/program";
import "./globals.css";

export const metadata: Metadata = {
  title: `${program.title} — Guided Journey Demo`,
  description: program.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header
          data-testid="site-header"
          className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur"
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600 text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <path d="M12 21s-7.5-4.7-10-9.3C.3 8.6 2.2 5 5.7 5c2 0 3.4 1.1 4.3 2.3.4.6 1.6.6 2 0C13 6.1 14.3 5 16.3 5c3.5 0 5.4 3.6 3.7 6.7C21.5 16.3 12 21 12 21z" />
                </svg>
              </span>
              <span className="text-base font-bold tracking-tight">
                {program.title}
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link
                href="/"
                className="rounded-lg px-3 py-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
              >
                Dashboard
              </Link>
              <Link
                href="/settings"
                className="rounded-lg px-3 py-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
              >
                Settings
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-8 pt-4 text-xs text-stone-400">
          Content-driven demo — every section and step renders from{" "}
          <code>data/program.json</code>. Coaching copy is educational, not
          medical advice.
        </footer>
      </body>
    </html>
  );
}
