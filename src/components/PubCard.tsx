import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "./Icon";
import { coverUrl, hueOf, isNew, sizeLabel } from "@/lib/format";
import type { Pub } from "@/lib/types";

function Cover({ pub, eager }: { pub: Pub; eager?: boolean }) {
  const c = coverUrl(pub.cover_key, "thumb");
  return (
    <span className="book">
      {c ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c} alt="" loading={eager ? "eager" : "lazy"} decoding="async" width={300} height={400} />
      ) : (
        <span className="nocover">{pub.title}</span>
      )}
    </span>
  );
}

/** Kartu katalog: sampul berbentuk buku di atas panel warna jenis publikasi. Seluruh kartu bisa diklik. */
export function PubCard({ pub, index = 0 }: { pub: Pub; index?: number }) {
  const hue = hueOf(pub.publication_types?.slug);
  const href = `/publikasi/${pub.slug}`;
  const hasPdf = !!pub.pdf_key;
  const size = sizeLabel(pub.pdf_size_bytes);
  return (
    <article className="card" style={{ "--hue": hue, "--i": index } as CSSProperties}>
      <div className="card-media" aria-hidden="true">
        {pub.year && <span className="pill yr">{pub.year}</span>}
        {isNew(pub.release_date) && <span className="pill new">Baru</span>}
        <Cover pub={pub} eager={index < 4} />
      </div>
      <div className="card-body">
        <div className="txt">
          {pub.publication_types && <span className="badge">{pub.publication_types.name}</span>}
          <h3>
            <Link href={href}>{pub.title}</Link>
          </h3>
          <p className="meta">
            <span><Icon name="pin" />{pub.region.replace("Kecamatan ", "Kec. ").replace("Kabupaten ", "Kab. ")}</span>
            {size && <span><Icon name="file" />{size}</span>}
          </p>
        </div>
        <div className="actions">
          <Link className={`btn primary${hasPdf ? "" : " off"}`} href={`/baca/${pub.slug}`} aria-label={`Baca ${pub.title}`}>
            <Icon name="bookOpen" /> Baca
          </Link>
          <a className={`btn icon${hasPdf ? "" : " off"}`} href={`/api/download/${pub.id}`} aria-label={`Unduh PDF ${pub.title}`} title="Unduh PDF">
            <Icon name="down" />
          </a>
        </div>
      </div>
    </article>
  );
}

/** Kartu kecil untuk rak geser. */
export function MiniCard({ pub }: { pub: Pub }) {
  return (
    <Link role="listitem" className="mini" href={`/publikasi/${pub.slug}`} style={{ "--hue": hueOf(pub.publication_types?.slug) } as CSSProperties}>
      <Cover pub={pub} />
      <h3>{pub.title}</h3>
      <p>{[pub.year, pub.region.replace("Kecamatan ", "Kec. ")].filter(Boolean).join(" · ")}</p>
    </Link>
  );
}

/** Ilustrasi untuk keadaan kosong. */
export function EmptyArt() {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <ellipse cx="80" cy="108" rx="60" ry="7" fill="currentColor" opacity=".08" />
      <path d="M30 30h44a8 8 0 0 1 8 8v62a6 6 0 0 0-6-6H30z" fill="#0093dd" opacity=".9" />
      <path d="M130 30H86a8 8 0 0 0-8 8v62a6 6 0 0 1 6-6h46z" fill="#68b92e" opacity=".9" />
      <path d="M38 44h30M38 54h26M38 64h30M90 44h30M90 54h22M90 64h28" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
      <circle cx="118" cy="30" r="16" fill="none" stroke="#eb891b" strokeWidth="6" />
      <path d="m130 42 12 12" stroke="#eb891b" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
