import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Statistik" };

const DAYS = 30;

export default async function Statistik() {
  const { db } = await requireAdmin();
  const since = new Date(Date.now() - DAYS * 86400_000).toISOString();

  const count = async (event: string, source?: string) => {
    let q = db.from("visit_events").select("id", { count: "exact", head: true }).eq("event", event).gte("created_at", since);
    if (source) q = q.eq("source", source);
    return (await q).count ?? 0;
  };
  const [visits, reads, downloads, qr, kiosk, web] = await Promise.all([
    count("visit"), count("read"), count("download"), count("visit", "qr"), count("visit", "kiosk"), count("visit", "web"),
  ]);

  // Kunjungan per hari (PostgREST membatasi 1000 baris per permintaan, jadi diambil bertahap)
  const perDay = new Map<string, number>();
  for (let from = 0; from < 5000; from += 1000) {
    const { data } = await db.from("visit_events").select("created_at").eq("event", "visit").gte("created_at", since).order("created_at").range(from, from + 999);
    for (const r of data ?? []) {
      const d = new Date(r.created_at).toLocaleDateString("sv-SE", { timeZone: "Asia/Makassar" });
      perDay.set(d, (perDay.get(d) ?? 0) + 1);
    }
    if (!data || data.length < 1000) break;
  }
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(Date.now() - (DAYS - 1 - i) * 86400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Makassar" });
    return { d, n: perDay.get(d) ?? 0 };
  });
  const max = Math.max(1, ...days.map((x) => x.n));

  const [{ data: topRead }, { data: topDl }, { count: total }] = await Promise.all([
    db.from("publications").select("id,title,view_count").gt("view_count", 0).order("view_count", { ascending: false }).limit(10),
    db.from("publications").select("id,title,download_count").gt("download_count", 0).order("download_count", { ascending: false }).limit(10),
    db.from("publications").select("id", { count: "exact", head: true }),
  ]);

  const List = ({ rows, field }: { rows: { id: string; title: string; [k: string]: unknown }[] | null; field: string }) => (
    <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
      {(rows ?? []).map((r) => (
        <li key={r.id}>
          <Link href={`/admin/${r.id}/edit`} style={{ textDecoration: "underline" }}>{r.title}</Link>{" "}
          <b>({String(r[field])})</b>
        </li>
      ))}
      {(rows ?? []).length === 0 && <li style={{ listStyle: "none", marginLeft: -20, color: "var(--mute)" }}>Belum ada data.</li>}
    </ol>
  );

  return (
    <>
      <h1>Statistik {DAYS} hari terakhir</h1>
      <div className="kpis">
        <div className="kpi"><b>{visits}</b><span>Kunjungan (sesi)</span></div>
        <div className="kpi"><b>{reads}</b><span>Publikasi dibaca</span></div>
        <div className="kpi"><b>{downloads}</b><span>Publikasi diunduh</span></div>
        <div className="kpi"><b>{total ?? 0}</b><span>Total publikasi</span></div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h2 style={{ font: "700 1rem var(--ui)", fontStyle: "normal", marginBottom: 4 }}>Kunjungan per hari</h2>
        <p style={{ color: "var(--mute)", fontSize: ".85rem", marginBottom: 12 }}>
          Dari QR code: <b>{qr}</b> · Dari PC kantor (tautan ?src=kiosk): <b>{kiosk}</b> · Lainnya: <b>{web}</b>
        </p>
        <div className="spark" role="img" aria-label={`Grafik kunjungan ${DAYS} hari terakhir, tertinggi ${max} per hari`}>
          {days.map((x) => <i key={x.d} title={`${x.d}: ${x.n}`} style={{ height: `${Math.max(3, (x.n / max) * 100)}%`, opacity: x.n ? 0.9 : 0.25 }} />)}
        </div>
        <p style={{ display: "flex", justifyContent: "space-between", color: "var(--mute)", fontSize: ".75rem", marginTop: 6 }}>
          <span>{days[0].d}</span><span>{days[days.length - 1].d}</span>
        </p>
      </div>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))" }}>
        <div className="panel"><h2 style={{ font: "700 1rem var(--ui)", fontStyle: "normal", marginBottom: 10 }}>Paling banyak dibaca</h2><List rows={topRead} field="view_count" /></div>
        <div className="panel"><h2 style={{ font: "700 1rem var(--ui)", fontStyle: "normal", marginBottom: 10 }}>Paling banyak diunduh</h2><List rows={topDl} field="download_count" /></div>
      </div>
    </>
  );
}
