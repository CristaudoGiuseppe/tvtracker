import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { Confetti } from "@/components/confetti";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/toast";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Visto", template: "%s, Visto" },
  description: "Il tuo diario di serie TV e film.",
};

// viewport-fit=cover makes env(safe-area-inset-bottom) non-zero on iPhone.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b251c",
};

export default function RootLayout({
  children,
  panel,
}: Readonly<{
  children: React.ReactNode;
  /** Statistiche or Impostazioni, sliding over the current page. */
  panel: React.ReactNode;
}>) {
  return (
    <html lang="it" className={archivo.variable}>
      <body>
        <Nav />
        <Confetti />
        <Toaster />
        <main className="min-h-svh pb-[var(--nav-clear)] lg:pb-0 lg:pl-48">
          {children}
        </main>
        {panel}
      </body>
    </html>
  );
}
