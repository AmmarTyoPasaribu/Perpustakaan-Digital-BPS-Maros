// Ambil seluruh daftar publikasi BPS Maros (metadata + link cover/PDF) -> data/publications.json
// Jalankan: node scripts/scrape-list.mjs
import { writeFile, mkdir, rename } from "node:fs/promises";

const URL_PAGE = "https://maroskab.bps.go.id/id/publication";
// ID server action "getListPublication" berubah setiap BPS deploy ulang situsnya,
// jadi dicari otomatis dari file JavaScript halaman publikasi.
async function discoverActionId() {
  const origin = new URL(URL_PAGE).origin;
  const html = await (await fetch(URL_PAGE, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
  const chunks = [...new Set(html.match(/_next\/static\/chunks\/[^"'\\]+?\.js/g) ?? [])];
  for (const c of chunks) {
    const js = await (await fetch(`${origin}/${c}`, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    const m = /createServerReference\)\("([0-9a-f]+)"[^)]*"getListPublication"\)/.exec(js);
    if (m) return m[1];
  }
  throw new Error("ID server action getListPublication tidak ditemukan (struktur situs BPS berubah?)");
}
const ACTION_ID = await discoverActionId();
console.log("Action ID:", ACTION_ID);

// Parser format React Flight: baris "id:JSON\n" atau "id:T<hexLen>,<teks sepanjang hexLen byte>"
function parseFlight(buf) {
  const rows = new Map();
  let i = 0;
  while (i < buf.length) {
    const colon = buf.indexOf(0x3a, i);
    if (colon < 0) break;
    const id = buf.toString("utf8", i, colon);
    i = colon + 1;
    if (buf[i] === 0x54 /* T */) {
      const comma = buf.indexOf(0x2c, i);
      const len = parseInt(buf.toString("utf8", i + 1, comma), 16);
      rows.set(id, buf.toString("utf8", comma + 1, comma + 1 + len));
      i = comma + 1 + len;
    } else {
      let nl = buf.indexOf(0x0a, i);
      if (nl < 0) nl = buf.length;
      try { rows.set(id, JSON.parse(buf.toString("utf8", i, nl))); } catch { /* abaikan baris non-JSON */ }
      i = nl + 1;
    }
  }
  return rows;
}

// Ganti string "$<id>" dengan isi baris teks yang dirujuk
function resolveRefs(v, rows) {
  if (typeof v === "string") {
    const m = /^\$(\w+)$/.exec(v);
    return m && typeof rows.get(m[1]) === "string" ? rows.get(m[1]) : v;
  }
  if (Array.isArray(v)) return v.map((x) => resolveRefs(x, rows));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveRefs(x, rows)]));
  return v;
}

async function fetchPage(page) {
  const res = await fetch(URL_PAGE, {
    method: "POST",
    headers: {
      "Next-Action": ACTION_ID,
      "Content-Type": "text/plain;charset=UTF-8",
      Accept: "text/x-component",
      "User-Agent": "Mozilla/5.0 (perpustakaan-digital-bps-maros scraper)",
    },
    body: JSON.stringify(["id", { page, onlyTitle: true }]),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} pada halaman ${page}`);
  const rows = parseFlight(Buffer.from(await res.arrayBuffer()));
  if (!rows.has("1")) throw new Error(`Format respons tak dikenal pada halaman ${page}`);
  const json = resolveRefs(rows.get("1"), rows);
  const r = json.response;
  if (!json.status || r?.status !== "OK") throw new Error(`Respons gagal pada halaman ${page}`);
  return { meta: r.data[0], items: r.data[1] };
}

const sizeToMB = (s) => {
  const m = /([\d.,]+)\s*(KB|MB|GB)/i.exec(s ?? "");
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  return { KB: n / 1024, MB: n, GB: n * 1024 }[m[2].toUpperCase()];
};

const first = await fetchPage(1);
const pages = first.meta.pages;
const all = [...first.items];
for (let p = 2; p <= pages; p++) {
  let r;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { r = await fetchPage(p); break; }
    catch (e) { if (attempt === 3) throw e; await new Promise((s) => setTimeout(s, 1500 * attempt)); }
  }
  all.push(...r.items);
  console.log(`halaman ${p}/${pages} -> total ${all.length}`);
  await new Promise((s) => setTimeout(s, 400)); // jeda sopan
}

// Hilangkan duplikat berdasarkan pub_id
const unique = [...new Map(all.map((x) => [x.pub_id, x])).values()];
const out = unique.map((x) => ({ ...x, size_mb: sizeToMB(x.size) }));

await mkdir("data", { recursive: true });
// tulis atomik (file sementara lalu rename) supaya pembaca tidak pernah melihat file setengah jadi
await writeFile("data/publications.json.tmp", JSON.stringify(out, null, 2));
await rename("data/publications.json.tmp", "data/publications.json");

const total = out.reduce((a, x) => a + (x.size_mb ?? 0), 0);
const noSize = out.filter((x) => x.size_mb == null).length;
const noPdf = out.filter((x) => !x.pdf).length;
const noCover = out.filter((x) => !x.cover).length;
const biggest = Math.max(...out.map((x) => x.size_mb ?? 0));
console.log(`\nDiharapkan: ${first.meta.total} | Didapat (unik): ${out.length}`);
console.log(`Total ukuran PDF: ${total.toFixed(1)} MB (${(total / 1024).toFixed(2)} GB)`);
console.log(`File terbesar: ${biggest} MB | tanpa ukuran: ${noSize} | tanpa PDF: ${noPdf} | tanpa cover: ${noCover}`);
