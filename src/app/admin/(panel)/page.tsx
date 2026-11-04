import Link from "next/link";
import { DeleteButton } from "./DeleteButton";
import { requireAdmin } from "@/lib/admin";
import { coverUrl } from "@/lib/format";

const PER = 25;
type Props = { searchParams: Promise<{ q?: string; page?: string; ok?: string; err?: string }> };

export default async function AdminList({ searchParams }: Props) {
  const sp = await searchParams;
  const { db } = await requireAdmin();
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const q = (sp.q ?? "").replace(/[,()*%\\"']/g, " ").trim();

  let query = db
    .from("publications")
    .select("id,slug,title,year,region,pdf_key,cover_key,view_count,download_count,bps_has_update,publication_types(name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("title");
  if (q) query = query.or(`title.ilike.%${q}%,region.ilike.%${q}%`);
  const from = (page - 1) * PER;
  const { data, count } = await query.range(from, from + PER - 1);
  const rows = (data ?? []) as unknown as {
    id: string; slug: string; title: string; year: number | null; region: string; pdf_key: string | null; cover_key: string | null;
    view_count: number; download_count: number; bps_has_update: boolean; publication_types: { name: string } | null;
  }[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const link = (p: number) => `/admin?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1>Publikasi ({count ?? 0})</h1>
        <Link className="btn solid" href="/admin/new" style={{ flex: "none", padding: "9px 18px" }}>+ Tambah publikasi</Link>
      </div>

      {sp.ok && <div className="msg ok" role="status">{sp.ok === "dihapus" ? "Publikasi dihapus." : "Perubahan tersimpan."}</div>}
      {sp.err && <div className="msg err" role="alert">{sp.err}</div>}

      <form action="/admin" style={{ margin: "0 0 14px", display: "flex", gap: 8 }}>
        <input className="input" name="q" defaultValue={q} placeholder="Cari judul atau wilayah…" aria-label="Cari" style={{ maxWidth: 380 }} />
        <button className="btn plain" style={{ flex: "none", padding: "8px 18px" }}>Cari</button>
      </form>

      <div className="panel" style={{ padding: 0, overflowX: "auto" }}>
        <table className="tbl">
          <thead>
            <tr><th /><th>Judul</th><th>Jenis</th><th>Tahun</th><th>PDF</th><th>Dibaca / Unduh</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = coverUrl(r.cover_key, "thumb");
              return (
                <tr key={r.id}>
                  <td>{c ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c} alt="" /> : null}</td>
                  <td className="t">
                    <Link href={`/admin/${r.id}/edit`} style={{ fontWeight: 600 }}>{r.title}</Link>
                    <div style={{ color: "var(--mute)", fontSize: ".78rem" }}>{r.region}{r.bps_has_update ? " · ada pembaruan di BPS" : ""}</div>
                  </td>
                  <td>{r.publication_types?.name ?? "–"}</td>
                  <td>{r.year ?? "–"}</td>
                  <td>{r.pdf_key ? "✓" : "–"}</td>
                  <td>{r.view_count} / {r.download_count}</td>
                  <td>
                    <div className="row-actions">
                      <Link className="btn plain" href={`/publikasi/${r.slug}`} target="_blank">Lihat</Link>
                      <Link className="btn plain" href={`/admin/${r.id}/edit`}>Edit</Link>
                      <DeleteButton id={r.id} title={r.title} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--mute)", padding: 30 }}>Tidak ada publikasi.</td></tr>}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="pager" aria-label="Halaman">
          {page > 1 && <Link href={link(page - 1)}>‹</Link>}
          <span style={{ border: 0, background: "none" }}>Halaman {page} dari {pages}</span>
          {page < pages && <Link href={link(page + 1)}>›</Link>}
        </nav>
      )}
    </>
  );
}
