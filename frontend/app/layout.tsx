import type { Metadata } from "next";
import { Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-display-stack",
  display: "swap",
  weight: ["300", "400", "500", "600"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono-stack",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RAG//STATION — document retrieval terminal",
  description: "A retrieval-augmented dialogue station for documents.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${mono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        {/* Cold-start strip */}
        <div className="border-b border-rule bg-jet text-bone">
          <div className="max-w-[1400px] mx-auto px-6 py-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.18em]">
            <span className="flex items-center gap-2">
              <span className="inline-block w-1.5 h-1.5 bg-signal" />
              <span>node: render.com · free tier · cold start &lt; 60s</span>
            </span>
            <span className="hidden sm:inline">tx layer: vercel.app</span>
          </div>
        </div>

        {/* Header / station identity */}
        <header className="border-b border-rule bg-bone">
          <div className="max-w-[1400px] mx-auto px-6 py-4 grid grid-cols-12 items-end gap-4">
            <Link href="/notebooks" className="col-span-12 sm:col-span-6 flex items-baseline gap-3 group">
              <span className="display text-[34px] leading-none font-medium">
                RAG<span className="text-signal">//</span>STATION
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-jet-mute font-mono">
                · v0.1 · retrieval terminal
              </span>
            </Link>

            <nav className="col-span-12 sm:col-span-6 flex items-center justify-end gap-6 text-[11px] uppercase tracking-[0.18em] font-mono">
              <Link
                href="/notebooks"
                className="relative pb-1 hover:text-signal transition-colors"
              >
                <span className="text-jet-mute mr-1">01</span>archive
              </Link>
              <Link
                href="/metrics"
                className="relative pb-1 hover:text-signal transition-colors"
              >
                <span className="text-jet-mute mr-1">02</span>telemetry
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1 flex flex-col">{children}</main>

        {/* Hard footer rule */}
        <footer className="border-t border-rule">
          <div className="max-w-[1400px] mx-auto px-6 py-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] font-mono text-jet-mute">
            <span>// end of transmission</span>
            <span>set in newsreader · jetbrains mono</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
