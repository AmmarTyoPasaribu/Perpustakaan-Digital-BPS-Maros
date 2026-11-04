import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { MiniCard } from "@/components/PubCard";
import { ResumeHint } from "@/components/ReadingUI";
import { Abstract, ShareButton, Shelf } from "@/components/ui";
import { coverUrl, dateLabel, hueOf, sizeLabel } from "@/lib/format";
import { getBySlug, getRelated } from "@/lib/queries";
import { qrSvg, siteOrigin } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await getBySlug((await params).slug);
  if (!p) return { title: "Publikasi tidak ditemukan" };
  const img = coverUrl(p.cover_key, "medium");
  return {
    title: p.title,
    description: p.abstract?.slice(0, 160),
    openGraph: { title: p.title, description: p.abstract?.slice(0, 160) ?? undefined, images: img ? [img] : undefined },
  };
}

export default async function Detail({ params }: Props) {
  const pub = await getBySlug((await params).slug);
  if (!pub) notFound();

  const [related, origin] = await Promise.all([getRelated(pub, 12), siteOrigin()]);
  const qr = await qrSvg(`${origin}/publikasi/${pub.slug}?src=qr`);
  const cover = coverUrl(pub.cover_key, "medium");
  const hue = hueOf(pub.publication_types?.slug);
  const hasPdf = !!pub.pdf_key;
  const size = sizeLabel(pub.pdf_size_bytes);
  const facts: [string, string | null][] = [
    ["Jenis", pub.publication_types?.name ?? null],
    ["Tahun", pub.year ? String(pub.year) : null],
    ["Wilayah", pub.region],
    ["Tanggal rilis", dateLabel(pub.release_date)],
    ["Ukuran PDF", size],
    ["ISSN", pub.issn],
    ["Nomor katalog", pub.catalog_number],
    ["Dibaca", pub.view_count ? `${pub.view_count} kali` : null],
    ["Diunduh", pub.download_count ? `${pub.download_count} kali` : null],
  ];

  return (
    <article style={{ "--hue": hue } as CSSProperties}>
      <nav className="crumbs" aria-label="Lokasi">
        <Link href="/"><Icon name="home" /> Beranda</Link>
        <Icon name="right" />
        {pub.publication_types ? <Link href={`/?jenis=${pub.publication_types.slug}`}>{pub.publication_types.name}</Link> : <span>Publikasi</span>}
      </nav>

      <header className="dhero">
        {cover && <div className="dhero-bg" style={{ backgroundImage: `url(${cover})` }} aria-hidden="true" />}
        <span className="book">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={`Sampul ${pub.title}`} width={280} height={373} />
          ) : (
            <span className="nocover">{pub.title}</span>
          )}
        </span>
        <div className="fade-in">
          {pub.publication_types && <span className="badge">{pub.publication_types.name}</span>}
          <h1>{pub.title}</h1>
          <div className="dmeta">
            {pub.year && <span><Icon name="calendar" size={15} /> {pub.year}</span>}
            <span><Icon name="pin" size={15} /> {pub.region}</span>
            {size && <span><Icon name="file" size={15} /> PDF {size}</span>}
            {pub.view_count > 0 && <span><Icon name="eye" size={15} /> {pub.view_count}× dibaca</span>}
          </div>
          <div className="cta">
            <Link className={`btn primary lg${hasPdf ? "" : " off"}`} href={`/baca/${pub.slug}`}>
              <Icon name="bookOpen" /> Baca sekarang
            </Link>
            <a className={`btn lg${hasPdf ? "" : " off"}`} href={`/api/download/${pub.id}`}>
              <Icon name="down" /> Unduh PDF
            </a>
            <ShareButton title={pub.title} path={`/publikasi/${pub.slug}`} />
          </div>
          {!hasPdf && <p className="resume">Berkas PDF publikasi ini belum tersedia di perpustakaan.</p>}
          <ResumeHint slug={pub.slug} />
        </div>
      </header>

      <div className="dgrid">
        <section className="panel" aria-labelledby="abs-h">
          <h2 id="abs-h">Tentang publikasi ini</h2>
          {pub.abstract ? <Abstract text={pub.abstract} /> : <p className="mute">Belum ada abstrak untuk publikasi ini.</p>}
        </section>
        <aside style={{ display: "grid", gap: 18 }}>
          <section className="panel" aria-labelledby="info-h">
            <h2 id="info-h">Informasi</h2>
            <dl className="facts">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
          <section className="panel qrbox" aria-labelledby="qr-h">
            <h2 id="qr-h" style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              <Icon name="phone" /> Lanjutkan di HP
            </h2>
            <span className="qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR code menuju halaman publikasi ini" />
            <p>Pindai dengan kamera HP untuk membuka publikasi ini di perangkatmu sendiri.</p>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="sect reveal" style={{ marginTop: 40 }} aria-labelledby="rel-h">
          <div className="sect-h">
            <div>
              <h2 id="rel-h">Publikasi sejenis</h2>
              <p>Lainnya dari {pub.publication_types?.name ?? "jenis ini"}.</p>
            </div>
            {pub.publication_types && (
              <Link className="more" href={`/?jenis=${pub.publication_types.slug}`}>Lihat semua <Icon name="arrowRight" /></Link>
            )}
          </div>
          <Shelf label="Publikasi sejenis">
            {related.map((p) => (
              <MiniCard key={p.id} pub={p} />
            ))}
          </Shelf>
        </section>
      )}
    </article>
  );
}
