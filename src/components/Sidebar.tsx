"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "./Icon";
import { hueOf } from "@/lib/format";
import type { Facets } from "@/lib/types";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Beranda", icon: "home" },
  { href: "/?semua=1", label: "Semua publikasi", icon: "grid" },
  { href: "/terpopuler", label: "Terpopuler", icon: "trend" },
  { href: "/tentang", label: "Tentang & panduan", icon: "info" },
];

export function Sidebar({ facets }: { facets: Facets }) {
  const path = usePathname();
  const sp = useSearchParams();
  const router = useRouter();
  const [allYears, setAllYears] = useState(false);

  // Tutup menu geser (HP) saat pindah halaman
  useEffect(() => {
    const box = document.getElementById("nav") as HTMLInputElement | null;
    if (box) box.checked = false;
  }, [path]);

  const onCatalog = path === "/";
  const jenis = onCatalog ? (sp.get("jenis") ?? "").split(",").filter(Boolean) : [];
  const tahun = onCatalog ? sp.get("tahun") : null;
  const wilayah = onCatalog ? (sp.get("wilayah") ?? "") : "";
  const anyFilter = jenis.length > 0 || !!tahun || !!wilayah;
  const browsing = onCatalog && !sp.toString();

  function go(mut: (p: URLSearchParams) => void) {
    const p = new URLSearchParams(onCatalog ? sp.toString() : "");
    mut(p);
    p.delete("page");
    p.delete("semua");
    const s = p.toString();
    router.push(s ? `/?${s}` : "/?semua=1", { scroll: false });
  }

  function toggleType(slug: string) {
    go((p) => {
      const cur = new Set((p.get("jenis") ?? "").split(",").filter(Boolean));
      if (cur.has(slug)) cur.delete(slug);
      else cur.add(slug);
      if (cur.size) p.set("jenis", [...cur].join(","));
      else p.delete("jenis");
    });
  }

  const years = allYears ? facets.years : facets.years.slice(0, 9);
  const isActive = (href: string) =>
    href === "/" ? browsing : href.startsWith("/?") ? onCatalog && !browsing : path === href;

  return (
    <aside className="side" aria-label="Navigasi dan filter">
      <div className="side-in">
        <div className="side-head">
          <span>Menu & filter</span>
          <label htmlFor="nav" className="btn icon sm ghost" aria-label="Tutup menu">
            <Icon name="x" />
          </label>
        </div>

        <nav className="menu" aria-label="Menu utama">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={isActive(n.href) ? "on" : undefined} aria-current={isActive(n.href) ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="fhead">
          <h3>Saring koleksi</h3>
          {anyFilter && (
            <button type="button" onClick={() => router.push("/?semua=1", { scroll: false })}>
              Atur ulang
            </button>
          )}
        </div>

        <details className="fgroup" open>
          <summary>
            Jenis publikasi <Icon name="chevDown" />
          </summary>
          {facets.types.map((t) => (
            <label key={t.slug} className="ck" style={{ "--hue": hueOf(t.slug) } as CSSProperties}>
              <input type="checkbox" checked={jenis.includes(t.slug)} onChange={() => toggleType(t.slug)} />
              <span className="box" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12.5 10 17l9-10" /></svg>
              </span>
              <span>{t.name}</span>
              <em>{t.count}</em>
            </label>
          ))}
        </details>

        <details className="fgroup" open>
          <summary>
            Tahun terbit <Icon name="chevDown" />
          </summary>
          <div className="chips">
            <button type="button" className={`chip${!tahun ? " on" : ""}`} aria-pressed={!tahun} onClick={() => go((p) => p.delete("tahun"))}>
              Semua
            </button>
            {years.map((y) => {
              const on = tahun === String(y.year);
              return (
                <button
                  key={y.year}
                  type="button"
                  className={`chip${on ? " on" : ""}`}
                  aria-pressed={on}
                  onClick={() => go((p) => (on ? p.delete("tahun") : p.set("tahun", String(y.year))))}
                  title={`${y.count} publikasi`}
                >
                  {y.year}
                </button>
              );
            })}
            {facets.years.length > 9 && (
              <button type="button" className="chip" onClick={() => setAllYears(!allYears)}>
                {allYears ? "Lebih sedikit" : `+${facets.years.length - 9} tahun`}
              </button>
            )}
          </div>
        </details>

        <details className="fgroup" open>
          <summary>
            Wilayah <Icon name="chevDown" />
          </summary>
          <select
            aria-label="Filter wilayah"
            value={wilayah}
            onChange={(e) => go((p) => (e.target.value ? p.set("wilayah", e.target.value) : p.delete("wilayah")))}
          >
            <option value="">Semua wilayah</option>
            {facets.regions.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name} ({r.count})
              </option>
            ))}
          </select>
        </details>

        <p className="side-note">
          <b>Tips:</b> tekan <kbd>/</kbd> untuk mencari dari mana saja. Pilih beberapa jenis sekaligus untuk menggabungkan hasil.
        </p>
      </div>
    </aside>
  );
}
