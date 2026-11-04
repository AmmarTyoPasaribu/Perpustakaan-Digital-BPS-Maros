import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { getFacets } from "@/lib/queries";
import { qrSvg, siteOrigin } from "@/lib/site";

export const metadata = { title: "Tentang & panduan" };

const STEPS: { icon: IconName; hue: number; title: string; text: string }[] = [
  { icon: "search", hue: 200, title: "Cari", text: "Ketik judul, nama kecamatan, atau tahun di kolom pencarian. Saran judul muncul saat kamu mengetik." },
  { icon: "filter", hue: 95, title: "Saring", text: "Pilih jenis publikasi, tahun, atau wilayah di menu samping (di HP: tombol Filter di bawah)." },
  { icon: "bookOpen", hue: 30, title: "Baca", text: "Tekan Baca untuk membuka publikasi langsung di layar. Halaman terakhir yang kamu baca akan diingat." },
  { icon: "phone", hue: 280, title: "Bawa pulang", text: "Unduh PDF-nya, atau pindai QR di halaman publikasi untuk melanjutkan di HP-mu." },
];

export default async function Tentang() {
  const [facets, origin] = await Promise.all([getFacets(), siteOrigin()]);
  const qr = await qrSvg(`${origin}/?src=qr`);
  return (
    <>
      <nav className="crumbs" aria-label="Lokasi">
        <Link href="/"><Icon name="home" /> Beranda</Link>
        <Icon name="right" />
        <span>Tentang & panduan</span>
      </nav>

      <section className="hero fade-in" style={{ marginBottom: 32 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg" src="/brand/logo-bps.svg" alt="" />
        <span className="eyebrow"><Icon name="info" size={14} /> Tentang perpustakaan</span>
        <h1>Statistik Maros, <em>terbuka</em> untuk semua.</h1>
        <p className="lead" style={{ marginBottom: 0 }}>
          Perpustakaan Digital menghimpun {facets.total} buku dan publikasi statistik yang diterbitkan BPS Kabupaten Maros, mulai dari Kecamatan
          Dalam Angka, Statistik Daerah, sampai Produk Domestik Regional Bruto. Gratis dibaca dan diunduh.
        </p>
      </section>

      <section className="sect" aria-labelledby="cara-h">
        <div className="sect-h"><h2 id="cara-h">Cara memakai</h2></div>
        <div className="tiles">
          {STEPS.map((s, i) => (
            <div key={s.title} className="tile" style={{ "--hue": s.hue, minHeight: 190, justifyContent: "flex-start" } as CSSProperties}>
              <span className="glyph" aria-hidden="true"><Icon name={s.icon} /></span>
              <span>
                <b>{i + 1}. {s.title}</b>
                <span style={{ fontWeight: 500, color: "var(--ink-2)", fontSize: ".88rem", lineHeight: 1.5, display: "block", marginTop: 4 }}>{s.text}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="dgrid">
        <section className="panel">
          <h2>Sumber & hak cipta</h2>
          <div className="abs">
            <p>
              Seluruh publikasi bersumber dari situs resmi{" "}
              <a href="https://maroskab.bps.go.id/id/publication" target="_blank" rel="noopener" style={{ color: "var(--brand)", textDecoration: "underline" }}>
                BPS Kabupaten Maros
              </a>
              . Hak cipta setiap publikasi ada pada Badan Pusat Statistik.
            </p>
            <p>Butuh data lain atau konsultasi statistik? Silakan hubungi petugas Pelayanan Statistik Terpadu (PST) di kantor BPS Kabupaten Maros.</p>
          </div>
        </section>
        <section className="panel qrbox">
          <h2>Buka di HP</h2>
          <span className="qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR code menuju perpustakaan digital" />
          <p>Pindai untuk membuka perpustakaan ini di HP-mu.</p>
        </section>
      </div>
    </>
  );
}
