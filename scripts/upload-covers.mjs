// Buat thumbnail cover (WebP) dan unggah ke Supabase Storage (bucket publik "covers"),
// lalu set kolom publications.cover_key = <id publikasi>. Cover asli tetap tersimpan di Backblaze sebagai arsip.
// Pakai:  node --env-file=.env.local scripts/upload-covers.mjs
import sharp from "sharp";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !KEY) { console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di .env.local"); process.exit(1); }
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const SIZES = { thumb: 480, medium: 720 };
const CONCURRENCY = 6;

// 1) pastikan bucket publik ada
{
  const r = await fetch(`${URL_}/storage/v1/bucket`, {
    method: "POST", headers: { ...H, "Content-Type": "application/json" },
    body: JSON.stringify({ id: "covers", name: "covers", public: true, file_size_limit: 5 * 1024 * 1024, allowed_mime_types: ["image/webp", "image/jpeg", "image/png"] }),
  });
  const t = await r.text();
  if (!r.ok && !/already exists|Duplicate/i.test(t)) { console.error("Gagal membuat bucket:", r.status, t); process.exit(1); }
  console.log(r.ok ? "Bucket 'covers' dibuat (publik)." : "Bucket 'covers' sudah ada.");
}

// 2) peta bps_pub_id -> id publikasi
const rows = await (await fetch(`${URL_}/rest/v1/publications?select=id,bps_pub_id&limit=5000`, { headers: H })).json();
const idOf = Object.fromEntries(rows.filter((r) => r.bps_pub_id).map((r) => [r.bps_pub_id, r.id]));

const files = (await readdir("data/cover")).filter((f) => !f.endsWith(".part"));
let ok = 0, fail = 0;
const queue = [...files];

async function put(objPath, buf) {
  const r = await fetch(`${URL_}/storage/v1/object/covers/${objPath}`, {
    method: "POST",
    headers: { ...H, "Content-Type": "image/webp", "x-upsert": "true", "cache-control": "public, max-age=31536000, immutable" },
    body: buf,
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
}

async function worker() {
  while (queue.length) {
    const f = queue.shift();
    const pubId = f.split(".")[0];
    const id = idOf[pubId];
    if (!id) { fail++; console.error(`Tidak ada publikasi untuk ${f}`); continue; }
    try {
      // utamakan halaman 1 PDF (tajam, 720 px); cadangan: cover dari BPS (sering hanya 110 px)
      const src = await readFile(path.join("data/pdfcover", `${pubId}.png`)).catch(() => readFile(path.join("data/cover", f)));
      for (const [size, w] of Object.entries(SIZES)) {
        const buf = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
        await put(`${size}/${id}.webp`, buf);
      }
      const r = await fetch(`${URL_}/rest/v1/publications?id=eq.${id}`, {
        method: "PATCH", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ cover_key: id }),
      });
      if (!r.ok) throw new Error(`PATCH ${r.status} ${await r.text()}`);
      ok++;
    } catch (e) { fail++; console.error(`GAGAL ${f}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`Selesai. Berhasil: ${ok} | gagal: ${fail} | total berkas: ${files.length}`);
