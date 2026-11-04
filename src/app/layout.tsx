import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Fraunces: serif bergaya editorial untuk judul. Plus Jakarta Sans: huruf karya desainer Indonesia untuk teks.
const display = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-display", display: "swap" });
const ui = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-ui", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Perpustakaan Digital BPS Kabupaten Maros", template: "%s · Perpustakaan Digital BPS Maros" },
  description: "Baca dan unduh publikasi statistik BPS Kabupaten Maros: Kecamatan Dalam Angka, Statistik Daerah, PDRB, dan lainnya.",
  applicationName: "Perpustakaan Digital BPS Maros",
  appleWebApp: { title: "Perpus BPS Maros", capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#13120f" },
  ],
};

// Pasang tema sebelum halaman tampil supaya tidak berkedip
const THEME_INIT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${ui.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
