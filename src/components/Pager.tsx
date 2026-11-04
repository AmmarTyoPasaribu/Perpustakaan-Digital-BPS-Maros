import Link from "next/link";
import { filtersToQuery, type Filters } from "@/lib/queries";

export function Pager({ filters, total, pageSize }: { filters: Filters; total: number; pageSize: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const cur = Math.min(filters.page, pages);
  const href = (p: number) => `/${filtersToQuery(filters, { page: p > 1 ? String(p) : undefined }) || "?semua=1"}`;

  const nums = new Set([1, pages, cur - 1, cur, cur + 1]);
  const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <nav className="pager" aria-label="Halaman">
      {cur > 1 && (
        <Link href={href(cur - 1)} aria-label="Sebelumnya">
          ‹
        </Link>
      )}
      {list.map((n, i) => (
        <span key={n} style={{ display: "contents" }}>
          {i > 0 && n - list[i - 1] > 1 && <span className="gap">…</span>}
          <Link href={href(n)} className={n === cur ? "on" : undefined} aria-current={n === cur ? "page" : undefined}>
            {n}
          </Link>
        </span>
      ))}
      {cur < pages && (
        <Link href={href(cur + 1)} aria-label="Berikutnya">
          ›
        </Link>
      )}
    </nav>
  );
}
