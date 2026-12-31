import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Visto",
  description: "Il tuo diario di serie TV e film.",
};

// viewport-fit=cover is required for env(safe-area-inset-bottom) to be
// non-zero on iPhone, so the nav can clear the home-indicator gesture zone.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className={inter.variable}>
      <body className="antialiased">
        <Nav />
        <Toaster />
        {/* Full-width centred content; bottom padding clears the floating nav
            (~68px capsule + margin + safe-area) on every breakpoint. */}
        <div className="flex min-h-screen flex-col pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
          <main className="flex-1 px-5 pt-6 sm:px-8 md:px-10 md:pt-10">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
