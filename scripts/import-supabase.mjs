// Impor data/publications.json ke tabel `publications` di Supabase (upsert berdasarkan bps_pub_id).
// Prasyarat: supabase/schema.sql sudah dijalankan. File PDF/cover sudah diunggah ke Backblaze.
// Pakai:  node --env-file=.env.local scripts/import-supabase.mjs [--dry]
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !KEY) { console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di .env.local"); process.exit(1); }
const DRY = process.argv.includes("--dry");
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };

// ---- aturan jenis publikasi (urutan penting: yang pertama cocok menang) ----
const TYPE_RULES = [
  [/^kecamatan\s+.+\s+dalam angka/i, "kecamatan-dalam-angka"],
  [/maros dalam angka/i, "kabupaten-dalam-angka"],
  [/statistik daerah/i, "statistik-daerah"],
  [/(produk|pendapatan) domestik regional bruto|\bpdrb\b/i, "pdrb"],
  [/statistik kesejahteraan rakyat/i, "kesejahteraan-rakyat"],
  [/^indikator/i, "indikator"],
  [/indeks pembangunan manusia/i, "ipm"],
  [/sensus|pencacahan/i, "sensus"],
  [/survei kebutuhan data/i, "survei-kebutuhan-data"],
  [/^statistik/i, "statistik-sektoral"],
];
const typeSlug = (t) => TYPE_RULES.find(([re]) => re.test(t))?.[1] ?? "lainnya";

const titleCase = (s) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
function region(t) {
  // 14 kecamatan Maros + variasi ejaan di judul BPS (sama dengan scripts/fix-regions.mjs)
  const KEC = [["Tompobulu", /\b(tompobulu|tompu ?bulu|tompo bulu)\b/i], ...["Bantimurung", "Bontoa", "Camba", "Cenrana", "Lau", "Mallawa", "Mandai", "Maros Baru", "Marusu", "Moncongloe", "Simbang", "Tanralili", "Turikale"].map((n) => [n, new RegExp(`\\b${n}\\b`, "i")])];
  if (/maros dalam angka/i.test(t) && !/kecamatan/i.test(t)) return "Kabupaten Maros";
  const hit = KEC.find(([, re]) => re.test(t));
  return hit ? `Kecamatan ${hit[0]}` : "Kabupaten Maros";
}
function yearOf(p) {
  const ys = [...p.title.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => +m[1]);
  if (ys.length) return Math.max(...ys);
  return p.rl_date ? +p.rl_date.slice(0, 4) : null;
}
const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

async function rest(p, init = {}) {
  const r = await fetch(`${URL_}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`${init.method ?? "GET"} ${p} -> ${r.status} ${await r.text()}`);
  const text = await r.text(); // return=minimal -> badan kosong
  return text ? JSON.parse(text) : null;
}

const [pubs, types, deleted] = [
  JSON.parse(await readFile("data/publications.json", "utf8")),
  await rest("publication_types?select=id,slug"),
  await rest("deleted_publications?select=bps_pub_id"),
];
const typeId = Object.fromEntries(types.map((t) => [t.slug, t.id]));
if (!typeId.lainnya) { console.error("Tabel jenis kosong. Jalankan supabase/schema.sql dulu."); process.exit(1); }
const skip = new Set(deleted.map((d) => d.bps_pub_id));

const covers = Object.fromEntries((await readdir("data/cover")).filter((f) => !f.endsWith(".part")).map((f) => [f.split(".")[0], f]));
const pdfs = new Set((await readdir("data/pdf")).filter((f) => f.endsWith(".pdf")).map((f) => f.slice(0, -4)));

const usedSlugs = new Set();
const rows = [];
for (const p of pubs) {
  if (skip.has(p.pub_id)) continue;
  const year = yearOf(p);
  let slug = slugify(p.title);
  if (usedSlugs.has(slug)) slug = `${slug}-${p.pub_id.slice(0, 6)}`;
  usedSlugs.add(slug);
  rows.push({
    bps_pub_id: p.pub_id,
    title: p.title.trim(),
    slug,
    abstract: p.abstract?.trim() || null,
    issn: p.issn || null,
    release_date: p.rl_date || null,
    year,
    region: region(p.title),
    type_id: typeId[typeSlug(p.title)],
    pdf_key: pdfs.has(p.pub_id) ? `pdf/${p.pub_id}.pdf` : null,
    cover_key: covers[p.pub_id] ? `cover/${covers[p.pub_id]}` : null,
    pdf_size_bytes: pdfs.has(p.pub_id) ? (await stat(path.join("data/pdf", `${p.pub_id}.pdf`))).size : null,
    bps_updt_date: p.updt_date || null,
  });
}

const count = {};
for (const r of rows) { const s = types.find((t) => t.id === r.type_id).slug; count[s] = (count[s] ?? 0) + 1; }
console.log(`Siap impor ${rows.length} publikasi (dilewati karena pernah dihapus admin: ${skip.size})`);
console.table(count);
console.log(`Tanpa PDF: ${rows.filter((r) => !r.pdf_key).length} | tanpa cover: ${rows.filter((r) => !r.cover_key).length}`);
if (DRY) { console.log("--dry: tidak menulis apa pun."); process.exit(0); }

for (let i = 0; i < rows.length; i += 100) {
  await rest("publications?on_conflict=bps_pub_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(rows.slice(i, i + 100)),
  });
  console.log(`  ${Math.min(i + 100, rows.length)}/${rows.length}`);
}
console.log("Impor selesai.");
