"use client";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "./Icon";
import { Shelf } from "./ui";
import { coverUrl } from "@/lib/format";
import { clearRecent, getProgress, getRecent, type Recent } from "@/lib/reading";

/** Rak "Lanjutkan membaca" di beranda (hanya muncul bila ada riwayat di perangkat ini). */
export function ContinueReading() {
  const [items, setItems] = useState<Recent[]>([]);
  useEffect(() => setItems(getRecent()), []);
  if (items.length === 0) return null;
  return (
    <section className="sect fade-in" aria-labelledby="lanjut-h">
      <div className="sect-h">
        <div>
          <h2 id="lanjut-h">Lanjutkan membaca</h2>
          <p>Tersimpan di perangkat ini saja.</p>
        </div>
        <button
          type="button"
          className="btn sm ghost"
          onClick={() => {
            clearRecent();
            setItems([]);
          }}
        >
          Hapus riwayat
        </button>
      </div>
      <Shelf label="Lanjutkan membaca">
        {items.map((r) => {
          const c = coverUrl(r.cover_key, "thumb");
          const pct = r.total ? Math.round((r.page / r.total) * 100) : 0;
          return (
            <Link key={r.slug} role="listitem" className="mini" href={`/baca/${r.slug}?hal=${r.page}`} style={{ "--hue": r.hue } as CSSProperties}>
              <span className="book">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c ? <img src={c} alt="" loading="lazy" /> : <span className="nocover">{r.title}</span>}
              </span>
              <h3>{r.title}</h3>
              <div className="prog" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
              <p>Halaman {r.page} dari {r.total}</p>
            </Link>
          );
        })}
      </Shelf>
    </section>
  );
}

/** Pengingat di halaman detail: "Terakhir dibaca sampai halaman X". */
export function ResumeHint({ slug }: { slug: string }) {
  const [r, setR] = useState<Recent | undefined>();
  useEffect(() => setR(getProgress(slug)), [slug]);
  if (!r || r.page <= 1) return null;
  return (
    <p className="resume">
      <Icon name="clock" />
      <span>
        Terakhir kamu baca sampai halaman {r.page} dari {r.total}. <Link href={`/baca/${slug}?hal=${r.page}`}>Lanjutkan</Link>
      </span>
    </p>
  );
}
