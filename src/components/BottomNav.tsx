"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "./Icon";

export function BottomNav() {
  const path = usePathname();
  const sp = useSearchParams();
  const home = path === "/" && !sp.toString();
  return (
    <nav className="bottom" aria-label="Navigasi bawah">
      <Link href="/" className={home ? "on" : undefined} aria-current={home ? "page" : undefined}>
        <Icon name="home" />
        <span>Beranda</span>
      </Link>
      <label htmlFor="q" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
        <Icon name="search" />
        <span>Cari</span>
      </label>
      <Link href="/terpopuler" className={path === "/terpopuler" ? "on" : undefined}>
        <Icon name="trend" />
        <span>Populer</span>
      </Link>
      <label htmlFor="nav">
        <Icon name="filter" />
        <span>Filter</span>
      </label>
    </nav>
  );
}
