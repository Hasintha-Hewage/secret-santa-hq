import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { SnowfallCanvas } from "@/components/SnowfallCanvas";
import { Navbar } from "@/components/Navbar";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Secret Santa HQ — Spoiler-Free Holiday Gift Exchanges",
  description:
    "Fun, festive, heavily animated Secret Santa web app with mathematically guaranteed derangement shuffling, interactive gift reveals, live wishlists, and Blind Organizer Mode.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="CLASSIC_CHRISTMAS"
      className={`${fraunces.variable} ${plusJakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col antialiased">
        <AppProvider>
          <SnowfallCanvas />
          <Navbar />
          <main className="flex-1 relative z-20">{children}</main>
          <footer className="relative z-20 border-t border-[var(--border)] mt-16 py-6 text-center text-xs text-[var(--text-muted)]">
            <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p>
                🎄 <strong>Secret Santa HQ</strong> — Fair derangement shuffling &amp; Blind Organizer protection.
              </p>
              <p>Made with holiday cheer, zero spoilers, and questionable elf puns.</p>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
