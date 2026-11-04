"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Publikasi" },
  { href: "/admin/new", label: "Tambah" },
  { href: "/admin/statistik", label: "Statistik" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={path === l.href ? "on" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
