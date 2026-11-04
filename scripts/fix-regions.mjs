// Rapikan kolom wilayah: satukan ejaan kecamatan yang berbeda dan kenali judul tanpa kata "Kecamatan".
// Pakai: node --env-file=.env.local scripts/fix-regions.mjs [--dry]
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const DRY = process.argv.includes("--dry");

// 14 kecamatan di Kabupaten Maros + variasi ejaan yang ditemukan di judul BPS
const KEC = {
  Bantimurung: [], Bontoa: [], Camba: [], Cenrana: [], Lau: [], Mallawa: [], Mandai: [],
  "Maros Baru": [], Marusu: [], Moncongloe: [], Simbang: [], Tanralili: [],
  Tompobulu: ["Tompu Bulu", "Tompubulu", "Tompo Bulu"], Turikale: [],
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RULES = Object.entries(KEC).map(([name, alts]) => [name, new RegExp(`\\b(${[name, ...alts].map(esc).join("|")})\\b`, "i")]);

function regionFor(title) {
  if (/maros dalam angka|kabupaten maros\b/i.test(title) && !/kecamatan/i.test(title)) {
    // judul kabupaten, kecuali menyebut nama kecamatan secara eksplisit
    const hit = RULES.find(([, re]) => re.test(title.replace(/^.*?kabupaten maros/i, "")));
    if (!hit) return "Kabupaten Maros";
  }
  const hit = RULES.find(([, re]) => re.test(title));
  return hit ? `Kecamatan ${hit[0]}` : "Kabupaten Maros";
}

const rows = await (await fetch(`${URL_}/rest/v1/publications?select=id,title,region&limit=5000`, { headers: H })).json();
const changes = rows.map((r) => ({ ...r, next: regionFor(r.title) })).filter((r) => r.next !== r.region);
for (const c of changes) console.log(`${c.region.padEnd(26)} -> ${c.next.padEnd(26)} | ${c.title}`);
console.log(`\n${changes.length} perubahan${DRY ? " (--dry: tidak ditulis)" : ""}`);
if (!DRY) {
  for (const c of changes) {
    const r = await fetch(`${URL_}/rest/v1/publications?id=eq.${c.id}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ region: c.next }) });
    if (!r.ok) console.error("GAGAL", c.title, r.status, await r.text());
  }
  console.log("Selesai.");
}
