import { unstable_cache } from "next/cache";
import { supabasePublic } from "./supabase";
import { PUB_COLS, type Facets, type Pub } from "./types";

export const PAGE_SIZE = 24;

import { SORTS, type SortKey } from "./sorts";
export { SORTS, type SortKey };

export type Filters = { q: string; jenis: string[]; tahun?: number; wilayah?: string; sort: SortKey; page: number };
type SP = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFilters(sp: SP): Filters {
  const sortRaw = one(sp.sort) as SortKey | undefined;
  const tahun = parseInt(one(sp.tahun) ?? "", 10);
  const page = parseInt(one(sp.page) ?? "1", 10);
  return {
    q: (one(sp.q) ?? "").trim().slice(0, 100),
    jenis: (one(sp.jenis) ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    tahun: Number.isFinite(tahun) ? tahun : undefined,
    wilayah: one(sp.wilayah)?.trim() || undefined,
    sort: sortRaw && sortRaw in SORTS ? sortRaw : "terbaru",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Bangun query string dari filter (dipakai pagination & tautan). */
export function filtersToQuery(f: Partial<Filters>, extra: Record<string, string | undefined> = {}) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.jenis?.length) p.set("jenis", f.jenis.join(","));
  if (f.tahun) p.set("tahun", String(f.tahun));
  if (f.wilayah) p.set("wilayah", f.wilayah);
  if (f.sort && f.sort !== "terbaru") p.set("sort", f.sort);
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

// Hilangkan karakter yang punya arti khusus dalam filter PostgREST / pola LIKE
const sanitize = (q: string) => q.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim();

export async function listPublications(f: Filters): Promise<{ items: Pub[]; total: number }> {
  const db = supabasePublic();
  const inner = f.jenis.length > 0;
  let q = db
    .from("publications")
    .select(`${PUB_COLS}, publication_types${inner ? "!inner" : ""}(name,slug)`, { count: "exact" });

  if (inner) q = q.in("publication_types.slug", f.jenis);
  if (f.tahun) q = q.eq("year", f.tahun);
  if (f.wilayah) q = q.eq("region", f.wilayah);

  const term = sanitize(f.q);
  if (term) {
    const like = `%${term}%`;
    const conds = [`title.ilike.${like}`, `abstract.ilike.${like}`, `region.ilike.${like}`, `catalog_number.ilike.${like}`];
    if (/^\d{4}$/.test(term)) conds.push(`year.eq.${term}`);
    q = q.or(conds.join(","));
  }

  switch (f.sort) {
    case "terlama": q = q.order("release_date", { ascending: true, nullsFirst: false }).order("title"); break;
    case "judul-az": q = q.order("title", { ascending: true }); break;
    case "judul-za": q = q.order("title", { ascending: false }); break;
    case "tahun-baru": q = q.order("year", { ascending: false, nullsFirst: false }).order("title"); break;
    case "tahun-lama": q = q.order("year", { ascending: true, nullsFirst: false }).order("title"); break;
    case "populer": q = q.order("view_count", { ascending: false }).order("download_count", { ascending: false }).order("title"); break;
    default: q = q.order("release_date", { ascending: false, nullsFirst: false }).order("title");
  }

  const from = (f.page - 1) * PAGE_SIZE;
  const { data, count, error } = await q.range(from, from + PAGE_SIZE - 1);
  if (error) {
    // halaman di luar rentang menghasilkan error 416: anggap kosong
    if (error.code === "PGRST103") return { items: [], total: count ?? 0 };
    throw new Error(`Gagal memuat publikasi: ${error.message}`);
  }
  return { items: (data ?? []) as unknown as Pub[], total: count ?? 0 };
}

/** Data filter jarang berubah: di-cache 60 detik supaya tiap halaman tidak memuat ulang 437 baris. */
export const getFacets = unstable_cache(loadFacets, ["facets-v1"], { revalidate: 60 });

async function loadFacets(): Promise<Facets> {
  const db = supabasePublic();
  const [types, rows] = await Promise.all([
    db.from("publication_types").select("id,slug,name,sort_order").order("sort_order"),
    db.from("publications").select("type_id,year,region").limit(5000),
  ]);
  if (types.error || rows.error) throw new Error("Gagal memuat filter");
  const byType = new Map<number, number>(), byYear = new Map<number, number>(), byRegion = new Map<string, number>();
  for (const r of rows.data) {
    if (r.type_id != null) byType.set(r.type_id, (byType.get(r.type_id) ?? 0) + 1);
    if (r.year != null) byYear.set(r.year, (byYear.get(r.year) ?? 0) + 1);
    byRegion.set(r.region, (byRegion.get(r.region) ?? 0) + 1);
  }
  return {
    total: rows.data.length,
    types: types.data.map((t) => ({ id: t.id, slug: t.slug, name: t.name, count: byType.get(t.id) ?? 0 })).filter((t) => t.count > 0),
    years: [...byYear].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year),
    regions: [...byRegion].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, "id")),
  };
}

export async function getBySlug(slug: string): Promise<Pub | null> {
  const { data } = await supabasePublic()
    .from("publications")
    .select(`${PUB_COLS}, publication_types(name,slug)`)
    .eq("slug", slug)
    .maybeSingle();
  return (data as unknown as Pub) ?? null;
}

export async function getRelated(p: Pub, limit = 6): Promise<Pub[]> {
  if (!p.type_id) return [];
  const { data } = await supabasePublic()
    .from("publications")
    .select(`${PUB_COLS}, publication_types(name,slug)`)
    .eq("type_id", p.type_id)
    .neq("id", p.id)
    .order("year", { ascending: false, nullsFirst: false })
    .limit(limit);
  return (data ?? []) as unknown as Pub[];
}
