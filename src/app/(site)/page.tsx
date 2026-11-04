import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { Pager } from "@/components/Pager";
import { EmptyArt, MiniCard, PubCard } from "@/components/PubCard";
import { ContinueReading } from "@/components/ReadingUI";
import { SearchBox } from "@/components/SearchBox";
import { SortSelect } from "@/components/SortSelect";
import { CountUp, Shelf, ViewToggle } from "@/components/ui";
import { hueOf, initials } from "@/lib/format";
import { PAGE_SIZE, filtersToQuery, getFacets, listPublications, parseFilters, type Filters } from "@/lib/queries";
import type { Facets, Pub } from "@/lib/types";

type SP = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<SP> };

const FILTER_KEYS = ["q", "jenis", "tahun", "wilayah", "sort", "page", "semua"];
const isBrowse = (sp: SP) => !FILTER_KEYS.some((k) => sp[k] !== undefined);

export async function generateMetadata({ searchParams }: Props) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  return { title: f.q ? `Hasil pencarian “${f.q}”` : isBrowse(sp) ? { absolute: "Perpustakaan Digital BPS Kabupaten Maros" } : "Katalog publikasi" };
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat("id-ID", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Makassar" }).format(new Date()));
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
}

const base = (over: Partial<Filters>): Filters => ({ q: "", jenis: [], sort: "terbaru", page: 1, ...over });

export default async function Home({ searchParams }: Props) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  return isBrowse(sp) ? <Browse /> : <Results f={f} />;
}

/* ===================== Beranda ===================== */
async function Browse() {
  const [facets, latest, flagship, economy] = await Promise.all([
    getFacets(),
    listPublications(base({})),
    listPublications(base({ jenis: ["kabupaten-dalam-angka"], sort: "tahun-baru" })),
    listPublications(base({ jenis: ["pdrb", "indikator", "ipm", "kesejahteraan-rakyat"], sort: "tahun-baru" })),
  ]);
  const years = facets.years;
  const kecamatan = facets.regions.filter((r) => r.name.startsWith("Kecamatan")).length;
  const quick = facets.types.slice(0, 4);

  return (
    <>
      <section className="hero fade-in" aria-labelledby="hero-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg" src="/brand/logo-bps.svg" alt="" />
        <span className="eyebrow"><Icon name="sparkle" size={14} /> {greeting()}, selamat datang</span>
        <h1 id="hero-h">
          Yuk, <em>baca</em> <span className="u">publikasi</span> statistik Maros!
        </h1>
        <p className="lead">
          {facets.total} buku dan publikasi resmi BPS Kabupaten Maros, dari Kecamatan Dalam Angka sampai PDRB. Baca langsung di layar atau
          unduh gratis ke perangkatmu.
        </p>
        <SearchBox variant="hero" />
        <div className="quick">
          <span>Populer:</span>
          {quick.map((t) => (
            <Link key={t.slug} className="chip" href={`/?jenis=${t.slug}`}>
              {t.name}
            </Link>
          ))}
        </div>
        <div className="hero-stats">
          <div><CountUp value={facets.total} /><span>Publikasi</span></div>
          <div><CountUp value={kecamatan} /><span>Kecamatan</span></div>
          <div><CountUp value={years.length} /><span>Tahun terbit ({years.at(-1)?.year}–{years[0]?.year})</span></div>
        </div>
      </section>

      <ContinueReading />

      <ShelfSection id="unggulan" title="Kabupaten Maros Dalam Angka" note="Publikasi tahunan paling lengkap tentang Maros." more="/?jenis=kabupaten-dalam-angka" items={flagship.items} />

      <section className="sect reveal" aria-labelledby="jenis-h">
        <div className="sect-h">
          <div>
            <h2 id="jenis-h">Jelajahi menurut jenis</h2>
            <p>Setiap jenis punya warna sendiri supaya mudah dikenali.</p>
          </div>
        </div>
        <div className="tiles">
          {facets.types.map((t) => (
            <Link key={t.slug} className="tile" href={`/?jenis=${t.slug}`} style={{ "--hue": hueOf(t.slug) } as CSSProperties}>
              <span className="glyph" aria-hidden="true">{initials(t.name)}</span>
              <span>
                <b>{t.name}</b>
                <span>{t.count} publikasi</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <ShelfSection id="ekonomi" title="Ekonomi & kesejahteraan" note="PDRB, indikator, IPM, dan kesejahteraan rakyat." more="/?jenis=pdrb,indikator,ipm,kesejahteraan-rakyat" items={economy.items} />

      <RegionsSection facets={facets} />

      <section className="sect" id="katalog" aria-labelledby="semua-h">
        <div className="sect-h">
          <div>
            <h2 id="semua-h">Terbaru di perpustakaan</h2>
            <p>Diurutkan dari tanggal rilis terbaru.</p>
          </div>
          <Link className="more" href="/?semua=1">Lihat semua {latest.total} <Icon name="arrowRight" /></Link>
        </div>
        <div className="cards" id="katalog-grid">
          {latest.items.slice(0, 12).map((p, i) => (
            <PubCard key={p.id} pub={p} index={i} />
          ))}
        </div>
        <p style={{ textAlign: "center", marginTop: 28 }}>
          <Link className="btn solid lg" href="/?semua=1&page=1">
            Jelajahi seluruh koleksi <Icon name="arrowRight" />
          </Link>
        </p>
      </section>
    </>
  );
}

function ShelfSection({ id, title, note, more, items }: { id: string; title: string; note: string; more: string; items: Pub[] }) {
  if (items.length === 0) return null;
  return (
    <section className="sect reveal" aria-labelledby={`${id}-h`}>
      <div className="sect-h">
        <div>
          <h2 id={`${id}-h`}>{title}</h2>
          <p>{note}</p>
        </div>
        <Link className="more" href={more}>Lihat semua <Icon name="arrowRight" /></Link>
      </div>
      <Shelf label={title}>
        {items.slice(0, 14).map((p) => (
          <MiniCard key={p.id} pub={p} />
        ))}
      </Shelf>
    </section>
  );
}

function RegionsSection({ facets }: { facets: Facets }) {
  const regions = [...facets.regions].sort((a, b) => (a.name.startsWith("Kabupaten") ? -1 : b.name.startsWith("Kabupaten") ? 1 : a.name.localeCompare(b.name)));
  return (
    <section className="sect reveal" aria-labelledby="wilayah-h">
      <div className="sect-h">
        <div>
          <h2 id="wilayah-h">Jelajahi per wilayah</h2>
          <p>Data lengkap untuk kabupaten dan setiap kecamatan di Maros.</p>
        </div>
      </div>
      <div className="regions">
        {regions.map((r) => (
          <Link key={r.name} className="region" href={`/?wilayah=${encodeURIComponent(r.name)}`}>
            <span className="pin"><Icon name="pin" size={16} /></span>
            {r.name.replace("Kecamatan ", "")}
            <em>{r.count}</em>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ===================== Hasil (cari / filter / semua) ===================== */
async function Results({ f }: { f: Filters }) {
  const [{ items, total }, facets] = await Promise.all([listPublications(f), getFacets()]);
  const from = total === 0 ? 0 : (f.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(f.page * PAGE_SIZE, total);
  const typeName = (slug: string) => facets.types.find((t) => t.slug === slug)?.name ?? slug;

  const chips: { label: string; href: string }[] = [];
  if (f.q) chips.push({ label: `“${f.q}”`, href: `/${filtersToQuery({ ...f, q: "" }) || "?semua=1"}` });
  for (const j of f.jenis) chips.push({ label: typeName(j), href: `/${filtersToQuery({ ...f, jenis: f.jenis.filter((x) => x !== j) }) || "?semua=1"}` });
  if (f.tahun) chips.push({ label: `Tahun ${f.tahun}`, href: `/${filtersToQuery({ ...f, tahun: undefined }) || "?semua=1"}` });
  if (f.wilayah) chips.push({ label: f.wilayah, href: `/${filtersToQuery({ ...f, wilayah: undefined }) || "?semua=1"}` });

  const title = f.q
    ? `Hasil untuk “${f.q}”`
    : f.jenis.length === 1
      ? typeName(f.jenis[0])
      : f.wilayah && !f.jenis.length
        ? f.wilayah
        : chips.length
          ? "Hasil penyaringan"
          : "Semua publikasi";

  return (
    <>
      <nav className="crumbs" aria-label="Lokasi">
        <Link href="/"><Icon name="home" /> Beranda</Link>
        <Icon name="right" />
        <span>Katalog</span>
      </nav>
      <div className="results-h fade-in">
        <h1>{title}</h1>
      </div>

      {chips.length > 0 && (
        <div className="active">
          {chips.map((c) => (
            <Link key={c.label} className="chip on" href={c.href} aria-label={`Hapus filter ${c.label}`}>
              {c.label} <Icon name="x" />
            </Link>
          ))}
          <Link className="clear" href="/?semua=1">Hapus semua</Link>
        </div>
      )}

      <div className="toolbar">
        <p className="count" aria-live="polite">
          {total === 0 ? "Tidak ada hasil" : <>Menampilkan <b>{from}–{to}</b> dari <b>{total}</b> publikasi</>}
        </p>
        <div className="tb-r">
          <SortSelect value={f.sort} />
          <ViewToggle target="katalog-grid" />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <EmptyArt />
          <h2>Publikasi tidak ditemukan</h2>
          <p>Coba kata kunci lain, periksa ejaan, atau kurangi filter yang aktif.</p>
          <Link className="btn solid" href="/?semua=1">Lihat semua publikasi</Link>
        </div>
      ) : (
        <div className="cards" id="katalog-grid" data-view="grid">
          {items.map((p, i) => (
            <PubCard key={p.id} pub={p} index={i} />
          ))}
        </div>
      )}

      <Pager filters={f} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
