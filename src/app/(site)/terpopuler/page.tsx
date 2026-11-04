import Link from "next/link";
import { Icon } from "@/components/Icon";
import { EmptyArt, PubCard } from "@/components/PubCard";
import { listPublications, parseFilters } from "@/lib/queries";

export const metadata = { title: "Terpopuler" };
export const revalidate = 300;

export default async function Populer() {
  const { items } = await listPublications({ ...parseFilters({ sort: "populer" }), page: 1 });
  const top = items.filter((p) => p.view_count + p.download_count > 0).slice(0, 12);

  return (
    <>
      <nav className="crumbs" aria-label="Lokasi">
        <Link href="/"><Icon name="home" /> Beranda</Link>
        <Icon name="right" />
        <span>Terpopuler</span>
      </nav>
      <div className="results-h fade-in">
        <h1>Paling banyak dibuka</h1>
        <p className="mute">Publikasi yang paling sering dibaca dan diunduh pengunjung perpustakaan.</p>
      </div>
      {top.length === 0 ? (
        <div className="empty">
          <EmptyArt />
          <h2>Belum ada data kunjungan</h2>
          <p>Daftar ini terisi otomatis begitu pengunjung mulai membaca dan mengunduh publikasi.</p>
          <Link className="btn solid" href="/?semua=1">Mulai menjelajah</Link>
        </div>
      ) : (
        <div className="cards" style={{ marginTop: 18 }}>
          {top.map((p, i) => (
            <PubCard key={p.id} pub={p} index={i} />
          ))}
        </div>
      )}
    </>
  );
}
