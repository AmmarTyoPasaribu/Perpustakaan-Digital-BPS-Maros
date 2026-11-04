import Link from "next/link";
import { Suspense } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Icon } from "@/components/Icon";
import { SearchBox } from "@/components/SearchBox";
import { Sidebar } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Tracker } from "@/components/Tracker";
import { BackToTop, Toaster } from "@/components/ui";
import { getFacets } from "@/lib/queries";
import { qrSvg, siteOrigin } from "@/lib/site";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [facets, origin] = await Promise.all([getFacets(), siteOrigin()]);
  const homeQr = await qrSvg(`${origin}/?src=qr`);
  return (
    <>
      <a href="#konten" className="skip">Lewati ke konten</a>
      <input type="checkbox" id="nav" className="nav-toggle" aria-label="Buka menu" tabIndex={-1} />
      <label htmlFor="nav" className="scrim" aria-label="Tutup menu" />
      <header className="top">
        <label htmlFor="nav" className="burger btn icon ghost" aria-label="Buka menu dan filter">
          <Icon name="menu" />
        </label>
        <Link className="brand" href="/" aria-label="Perpustakaan Digital BPS Kabupaten Maros, ke beranda">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-bps.svg" alt="" width={44} height={34} />
          <span className="brand-t">
            <b>Perpustakaan Digital</b>
            <small>BPS Kabupaten Maros</small>
          </span>
        </Link>
        <Suspense fallback={<div className="searchbox" />}>
          <SearchBox />
        </Suspense>
        <div className="top-actions">
          <ThemeToggle />
          <Link className="iconbtn admin" href="/admin" title="Masuk admin">
            <Icon name="user" />
            <span>Admin</span>
          </Link>
        </div>
      </header>

      <div className="shell">
        <Suspense fallback={<aside className="side" />}>
          <Sidebar facets={facets} />
        </Suspense>
        <main id="konten" tabIndex={-1}>
          {children}
          <footer className="foot">
            <div className="fb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-bps.svg" alt="Logo BPS" width={46} height={36} />
              <div>
                <b>Perpustakaan Digital BPS Kabupaten Maros</b>
                <p>Koleksi {facets.total} publikasi statistik untuk tamu kantor dan masyarakat umum. Baca langsung atau unduh gratis.</p>
              </div>
            </div>
            <div>
              <b>Jelajahi</b>
              <ul>
                <li><Link href="/?semua=1">Semua publikasi</Link></li>
                <li><Link href="/terpopuler">Terpopuler</Link></li>
                <li><Link href="/tentang">Tentang & panduan</Link></li>
              </ul>
            </div>
            <div>
              <b>Sumber</b>
              <ul>
                <li><a href="https://maroskab.bps.go.id/id/publication" target="_blank" rel="noopener">maroskab.bps.go.id <Icon name="ext" size={12} /></a></li>
                <li><a href="https://www.bps.go.id" target="_blank" rel="noopener">bps.go.id <Icon name="ext" size={12} /></a></li>
                <li><Link href="/admin">Masuk admin</Link></li>
              </ul>
            </div>
            <div className="fqr">
              <span dangerouslySetInnerHTML={{ __html: homeQr }} aria-hidden="true" />
              <span>Pindai untuk membuka di HP</span>
            </div>
            <p className="copy">
              <span>© {new Date().getFullYear()} Badan Pusat Statistik Kabupaten Maros</span>
              <span>Hak cipta setiap publikasi ada pada BPS.</span>
            </p>
          </footer>
        </main>
      </div>

      <Suspense>
        <BottomNav />
      </Suspense>
      <BackToTop />
      <Toaster />
      <Tracker event="visit" />
    </>
  );
}
