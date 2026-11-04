export const sizeLabel = (bytes: number | null | undefined) =>
  bytes ? `${(bytes / 1048576).toFixed(1).replace(".", ",")} MB` : null;

export const dateLabel = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(d)) : null;

/** Warna (hue HSL) per jenis publikasi supaya mudah dikenali. */
const HUES: Record<string, number> = {
  "kecamatan-dalam-angka": 210,
  "kabupaten-dalam-angka": 26,
  "statistik-daerah": 170,
  pdrb: 340,
  "kesejahteraan-rakyat": 280,
  indikator: 45,
  ipm: 120,
  sensus: 12,
  "survei-kebutuhan-data": 190,
  "statistik-sektoral": 90,
  lainnya: 240,
};
export const hueOf = (slug?: string | null) => (slug && HUES[slug]) || 240;

/**
 * Alamat publik cover (thumbnail WebP di Supabase Storage, bucket "covers", di-cache CDN).
 * cover_key = nama dasar berkas; berkas baru memakai nama baru supaya cache tidak basi.
 */
export const coverUrl = (key: string | null | undefined, size: "thumb" | "medium" = "thumb") =>
  key ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/covers/${size}/${key}.webp` : null;

/** Publikasi dianggap "baru" bila dirilis dalam 120 hari terakhir. */
export const isNew = (d: string | null | undefined) => !!d && Date.now() - new Date(d).getTime() < 120 * 86400_000;

/** Huruf awal untuk ikon jenis publikasi, mis. "Kecamatan Dalam Angka" -> "KA". */
export const initials = (name: string) =>
  name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter((w) => w && w[0] === w[0].toUpperCase() && !/^(dan|di|&)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
