// Membuat 5 contoh tampilan statis di docs/mockups/ memakai data & cover asli.
// Jalankan: node scripts/make-mockups.mjs
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";

const pubs = JSON.parse(await readFile("data/publications.json", "utf8"));
const coverFiles = Object.fromEntries((await readdir("data/cover")).map((f) => [f.split(".")[0], f]));

// ---- klasifikasi (sama dengan scripts/import-supabase.mjs) ----
const TYPES = [
  [/^kecamatan\s+.+\s+dalam angka/i, "Kecamatan Dalam Angka", 210],
  [/maros dalam angka/i, "Kabupaten Dalam Angka", 260],
  [/statistik daerah/i, "Statistik Daerah", 170],
  [/(produk|pendapatan) domestik regional bruto|\bpdrb\b/i, "PDRB", 30],
  [/statistik kesejahteraan rakyat/i, "Kesejahteraan Rakyat", 340],
  [/^indikator/i, "Indikator", 20],
  [/indeks pembangunan manusia/i, "IPM", 290],
  [/sensus|pencacahan/i, "Sensus", 140],
  [/survei kebutuhan data/i, "Survei", 320],
  [/^statistik/i, "Statistik Sektoral", 90],
];
const typeOf = (t) => { const m = TYPES.find(([re]) => re.test(t)); return m ? { name: m[1], hue: m[2] } : { name: "Lainnya", hue: 0 }; };
const cap = (s) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
const regionOf = (t) => { const m = /kecamatan\s+(.+?)\s+(?:dalam angka|(?:19|20)\d{2})/i.exec(t); return m ? `Kec. ${cap(m[1].trim())}` : "Kab. Maros"; };
const yearOf = (p) => { const ys = [...p.title.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => +m[1]); return ys.length ? Math.max(...ys) : +p.rl_date.slice(0, 4); };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const all = pubs.map((p) => ({ ...p, type: typeOf(p.title), year: yearOf(p), region: regionOf(p.title) })).filter((p) => p.cover && coverFiles[p.pub_id]);
const typeCounts = {};
pubs.forEach((p) => { const n = typeOf(p.title).name; typeCounts[n] = (typeCounts[n] ?? 0) + 1; });

// contoh: satu per jenis, sisanya terbaru
const sample = [];
const seen = new Set();
for (const p of [...all].sort((a, b) => b.year - a.year)) if (!seen.has(p.type.name)) { seen.add(p.type.name); sample.push(p); }
for (const p of [...all].sort((a, b) => b.year - a.year)) if (sample.length < 12 && !sample.includes(p)) sample.push(p);
sample.sort((a, b) => b.year - a.year);
const shown = sample.slice(0, 12);

const ICON = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5V21.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  down: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
};
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

const sizeTxt = (p) => (p.size_mb ? `${p.size_mb.toFixed(1).replace(".", ",")} MB` : "–");

const card = (p) => `
<article class="card" style="--h:${p.type.hue}">
  <a class="cover" href="#"><img src="../../data/cover/${coverFiles[p.pub_id]}" alt="Sampul ${esc(p.title)}" loading="lazy"></a>
  <div class="body">
    <span class="badge">${p.type.name}</span>
    <h3><a href="#">${esc(p.title)}</a></h3>
    <p class="meta">${p.year} · ${p.region} · PDF ${sizeTxt(p)}</p>
    <div class="actions"><a class="btn primary" href="#">${ico("eye")}Baca</a><a class="btn" href="#">${ico("down")}Unduh</a></div>
  </div>
</article>`;

const page = (n, v) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Desain ${n} — ${v.name}</title>
${v.fonts ?? ""}
<style>${BASE}\n${v.css}</style></head>
<body class="v${n}">
<input type="checkbox" id="nav" class="nav-toggle" aria-label="Buka menu">
<header class="top">
  <label for="nav" class="burger" aria-label="Menu">${ico("menu")}</label>
  <a class="brand" href="#"><span class="logo">${ico("book")}</span><span class="brand-t"><b>Perpustakaan Digital</b><small>BPS Kabupaten Maros</small></span></a>
  <form class="search" onsubmit="return false">${ico("search")}<input type="search" placeholder="Cari judul, kecamatan, atau tahun…" aria-label="Cari publikasi"></form>
  <a class="admin" href="#">${ico("user")}<span>Admin</span></a>
</header>
<div class="shell">
  <aside class="side">
    <label for="nav" class="scrim" aria-label="Tutup menu"></label>
    <div class="side-in">
      <nav class="menu">
        <a class="on" href="#">${ico("grid")}Katalog</a>
        <a href="#">${ico("star")}Terpopuler</a>
        <a href="#">${ico("book")}Terbaru</a>
        <a href="#">${ico("info")}Tentang</a>
      </nav>
      <div class="fgroup"><h4>Jenis publikasi</h4>
        ${Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).map(([k, c], i) => `<label class="ck"><input type="checkbox"${i === 0 ? " checked" : ""}><span>${k}</span><em>${c}</em></label>`).join("")}
      </div>
      <div class="fgroup"><h4>Tahun</h4>
        <div class="chips">${[2026, 2025, 2024, 2023, 2022, 2021, 2020, "≤2019"].map((y, i) => `<a class="chip${i === 1 ? " on" : ""}" href="#">${y}</a>`).join("")}</div>
      </div>
      <div class="fgroup"><h4>Wilayah</h4>
        <select><option>Semua wilayah</option><option>Kab. Maros</option><option>Kec. Bantimurung</option><option>Kec. Camba</option><option>Kec. Turikale</option></select>
      </div>
    </div>
  </aside>
  <main>
    <section class="hero">
      <div><p class="eyebrow">Koleksi publikasi</p><h1>${v.h1}</h1><p class="lead">${v.lead}</p></div>
      <ul class="stats"><li><b>437</b><span>Publikasi</span></li><li><b>16</b><span>Kecamatan</span></li><li><b>2006–2026</b><span>Rentang tahun</span></li></ul>
    </section>
    <div class="toolbar">
      <p class="count">Menampilkan <b>1–12</b> dari <b>225</b> hasil</p>
      <label class="sort">Urutkan
        <select><option>Terbaru</option><option>Terlama</option><option>Judul A–Z</option><option>Judul Z–A</option><option>Tahun (naik)</option><option>Terpopuler</option></select>
      </label>
    </div>
    <div class="active"><span class="chip on">Kecamatan Dalam Angka ✕</span><span class="chip on">2025 ✕</span><a href="#">Hapus semua</a></div>
    <div class="cards ${v.layout}">${shown.map(card).join("")}</div>
    <nav class="pager" aria-label="Halaman"><a href="#">‹</a><a class="on" href="#">1</a><a href="#">2</a><a href="#">3</a><span>…</span><a href="#">19</a><a href="#">›</a></nav>
    <footer class="foot">
      <div><b>Perpustakaan Digital BPS Kabupaten Maros</b><p>Koleksi publikasi statistik untuk tamu dan masyarakat. Sumber data: maroskab.bps.go.id.</p></div>
      <div><b>Kontak</b><p>Kantor BPS Kabupaten Maros<br>Layanan Statistik Terpadu</p></div>
      <p class="copy">© 2026 BPS Kabupaten Maros · Contoh tampilan ${n}</p>
    </footer>
  </main>
</div>
<nav class="bottom"><a class="on" href="#">${ico("grid")}<span>Katalog</span></a><a href="#">${ico("search")}<span>Cari</span></a><a href="#">${ico("star")}<span>Populer</span></a><label for="nav">${ico("menu")}<span>Filter</span></label></nav>
</body></html>`;

// ================= CSS dasar (struktur & responsif, dipakai semua desain) =================
const BASE = `
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:var(--font);background:var(--bg);color:var(--ink);line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}h1,h2,h3,h4,p{margin:0}
.ico{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.nav-toggle{position:absolute;opacity:0;pointer-events:none}
.top{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:14px;padding:10px 20px;background:var(--top);border-bottom:1px solid var(--line);height:64px}
.burger{display:none;cursor:pointer;padding:8px;border-radius:10px}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.logo{flex:none;width:38px;height:38px;display:grid;place-items:center;background:var(--primary);color:var(--on-primary);border-radius:var(--r-s)}
.brand-t{display:flex;flex-direction:column;line-height:1.15}.brand-t small{color:var(--mute);font-size:.75rem}
.search{display:flex;align-items:center;gap:8px;flex:1;max-width:520px;margin-left:auto;padding:0 14px;height:42px;background:var(--field);border:1px solid var(--line);border-radius:var(--r-m);color:var(--mute)}
.search input{flex:1;border:0;background:none;font:inherit;color:var(--ink);outline:0;min-width:0}
.search:focus-within{border-color:var(--primary);box-shadow:0 0 0 3px var(--ring)}
.admin{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:var(--r-m);color:var(--mute);font-size:.9rem}.admin:hover{background:var(--field)}
.shell{display:grid;grid-template-columns:272px minmax(0,1fr)}
.side{position:sticky;top:64px;height:calc(100vh - 64px);overflow:auto;background:var(--side);border-right:1px solid var(--line)}
.side-in{padding:18px 16px 32px;display:flex;flex-direction:column;gap:22px}
.scrim{display:none}
.menu{display:flex;flex-direction:column;gap:2px}
.menu a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--r-s);color:var(--mute);font-weight:500}
.menu a:hover{background:var(--field);color:var(--ink)}.menu a.on{background:var(--primary);color:var(--on-primary)}
.fgroup h4{font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:8px}
.ck{display:flex;align-items:center;gap:9px;padding:5px 2px;font-size:.92rem;cursor:pointer}
.ck input{accent-color:var(--primary);width:16px;height:16px}.ck span{flex:1}.ck em{font-style:normal;color:var(--mute);font-size:.8rem}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;padding:4px 11px;border:1px solid var(--line);border-radius:999px;font-size:.84rem;background:var(--card);color:var(--ink)}
.chip.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
select{font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:var(--r-s);padding:8px 10px;width:100%}
main{padding:28px clamp(16px,3vw,40px) 40px;min-width:0}
.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-bottom:24px}
.eyebrow{font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);font-weight:700;margin-bottom:6px}
h1{font-family:var(--head);font-size:clamp(1.7rem,3.2vw,2.6rem);line-height:1.1;letter-spacing:-.01em}
.lead{color:var(--mute);margin-top:8px;max-width:52ch}
.stats{display:flex;gap:10px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
.stats li{padding:10px 16px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-m);display:flex;flex-direction:column;min-width:96px}
.stats b{font-family:var(--head);font-size:1.25rem}.stats span{color:var(--mute);font-size:.78rem}
.toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.count{color:var(--mute);font-size:.92rem}.count b{color:var(--ink)}
.sort{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:.9rem}.sort select{width:auto}
.active{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:18px}.active a{color:var(--primary);font-size:.86rem;margin-left:4px}
.cards{display:grid;gap:18px}
.cards.grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-m);overflow:hidden;display:flex;flex-direction:column;transition:transform .18s,box-shadow .18s}
.card:hover{transform:translateY(-3px);box-shadow:var(--shadow)}
.cover{display:block;background:var(--field);aspect-ratio:3/4;overflow:hidden}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.body{padding:14px;display:flex;flex-direction:column;gap:7px;flex:1}
.badge{align-self:flex-start;font-size:.7rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:3px 8px;border-radius:6px;background:var(--badge);color:var(--badge-ink)}
.card h3{font-family:var(--head);font-size:1rem;line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.meta{color:var(--mute);font-size:.82rem}
.actions{display:flex;gap:8px;margin-top:auto;padding-top:6px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:var(--r-s);font-size:.86rem;font-weight:600;background:var(--card)}
.btn:hover{border-color:var(--primary);color:var(--primary)}
.btn.primary{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}.btn.primary:hover{filter:brightness(1.08);color:var(--on-primary)}
.pager{display:flex;gap:6px;justify-content:center;margin:30px 0 8px;color:var(--mute)}
.pager a{min-width:38px;height:38px;display:grid;place-items:center;border:1px solid var(--line);border-radius:var(--r-s);background:var(--card)}
.pager a.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.foot{margin-top:36px;padding-top:24px;border-top:1px solid var(--line);display:grid;grid-template-columns:2fr 1fr;gap:20px;color:var(--mute);font-size:.88rem}
.foot b{color:var(--ink)}.foot p{margin-top:4px}.copy{grid-column:1/-1;font-size:.8rem}
.bottom{display:none}
@media (max-width:900px){
  .burger{display:grid}.brand-t small{display:none}.admin span{display:none}.stats{display:none}
  .shell{grid-template-columns:1fr}
  .side{position:fixed;inset:0 auto 0 0;width:min(86vw,320px);height:100vh;z-index:60;transform:translateX(-102%);transition:transform .25s;box-shadow:var(--shadow)}
  #nav:checked ~ .shell .side{transform:none}
  #nav:checked ~ .shell .scrim{display:block;position:fixed;inset:0;left:min(86vw,320px);background:rgba(0,0,0,.45);z-index:59}
  main{padding-bottom:96px}
  .cards.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .foot{grid-template-columns:1fr}
  .bottom{display:flex;position:fixed;inset:auto 0 0 0;z-index:45;background:var(--top);border-top:1px solid var(--line);padding:6px 8px calc(6px + env(safe-area-inset-bottom))}
  .bottom a,.bottom label{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0;font-size:.72rem;color:var(--mute);cursor:pointer}
  .bottom .on{color:var(--primary);font-weight:700}
}
@media (max-width:520px){.brand-t{display:none}.top{gap:8px;padding:10px 12px}}
@media (max-width:420px){.body{padding:10px}.btn{padding:7px 6px;font-size:.8rem}.search{height:40px}}
`;

// ================= 5 desain =================
const V = [
  { // 1
    name: "Biru Institusi", h1: "Katalog Publikasi", layout: "grid",
    lead: "Telusuri seluruh publikasi statistik BPS Kabupaten Maros, baca langsung atau unduh PDF-nya.",
    css: `.v1{--font:"Segoe UI",system-ui,sans-serif;--head:"Segoe UI",system-ui,sans-serif;--bg:#f2f6fb;--top:#fff;--side:#fff;--card:#fff;--field:#eef3f9;--line:#dbe4ef;--ink:#16253a;--mute:#5d6f85;
--primary:#0b5cad;--on-primary:#fff;--accent:#e08a00;--ring:#0b5cad33;--r-s:8px;--r-m:12px;--badge:#e5f0fb;--badge-ink:#0b5cad;--shadow:0 10px 28px #0b2a5a1f}
.v1 .top{border-bottom:3px solid var(--accent)}.v1 .hero{background:linear-gradient(120deg,#0b5cad,#0a3f7d);color:#fff;padding:26px 28px;border-radius:16px}
.v1 .hero .lead,.v1 .hero .stats span{color:#cfe1f6}.v1 .hero .eyebrow{color:#ffc766}.v1 .stats li{background:#ffffff1c;border-color:#ffffff33;color:#fff}`
  },
  { // 2
    name: "Editorial Perpustakaan", h1: "Rak Publikasi", layout: "list",
    fonts: "", lead: "Arsip terbitan statistik daerah, tersusun seperti rak perpustakaan. Pilih judul, lalu baca atau bawa pulang berkas digitalnya.",
    css: `.v2{--font:Georgia,"Times New Roman",serif;--head:Georgia,"Times New Roman",serif;--bg:#f8f3e8;--top:#fbf7ee;--side:#f3ecdc;--card:#fffdf8;--field:#efe6d3;--line:#dccfb4;--ink:#2a2018;--mute:#7a6a55;
--primary:#8c2f2f;--on-primary:#fff8ee;--accent:#8c2f2f;--ring:#8c2f2f33;--r-s:3px;--r-m:4px;--badge:#efe0c6;--badge-ink:#6d4b1d;--shadow:0 8px 22px #4a361c22}
.v2 .menu a,.v2 .fgroup h4,.v2 .btn,.v2 .badge,.v2 .meta,.v2 .count,.v2 .chip,.v2 .stats span{font-family:"Segoe UI",system-ui,sans-serif}
.v2 .logo{border-radius:50%}.v2 h1{font-style:italic;font-weight:400}.v2 .hero{border-bottom:2px double var(--line);padding-bottom:18px}.v2 .stats li{background:transparent;border:0;border-left:2px solid var(--primary);border-radius:0}
.v2 .cards.list{grid-template-columns:1fr;gap:0}
.v2 .cards.list .card{flex-direction:row;border-radius:0;border-width:0 0 1px;background:transparent;gap:18px;padding:16px 4px}.v2 .card:hover{transform:none;box-shadow:none;background:#fffdf8}
.v2 .cards.list .cover{width:96px;flex:none;aspect-ratio:3/4;box-shadow:4px 4px 0 #cdbd9c}
.v2 .cards.list .body{padding:0}.v2 .card h3{font-size:1.2rem;-webkit-line-clamp:2}.v2 .actions{max-width:260px}
@media (max-width:900px){.v2 .cards.list .cover{width:78px}.v2 .card h3{font-size:1.02rem}}`
  },
  { // 3
    name: "Gelap Modern", h1: "Jelajahi Publikasi", layout: "grid",
    lead: "Cari, saring, dan baca publikasi statistik Kabupaten Maros dengan tampilan yang nyaman di mata.",
    css: `.v3{--font:Inter,"Segoe UI",system-ui,sans-serif;--head:Inter,"Segoe UI",system-ui,sans-serif;--bg:#0b1016;--top:#0f161eee;--side:#0e141b;--card:#141c26;--field:#1a2430;--line:#243140;--ink:#e8eef5;--mute:#8da0b5;
--primary:#2dd4bf;--on-primary:#04201c;--accent:#2dd4bf;--ring:#2dd4bf40;--r-s:10px;--r-m:16px;--badge:#12343a;--badge-ink:#5eead4;--shadow:0 14px 34px #00000066}
.v3 .top{backdrop-filter:blur(10px)}.v3 .hero{background:radial-gradient(900px 260px at 0% 0%,#14323a,transparent 70%),var(--card);border:1px solid var(--line);padding:26px 28px;border-radius:20px}
.v3 .card{background:linear-gradient(180deg,#171f2b,#121a24)}.v3 .card:hover{border-color:#2dd4bf88}.v3 .cover{filter:brightness(.92)}
.v3 select,.v3 .search input{color-scheme:dark}.v3 .btn{background:#1a2430}`
  },
  { // 4
    name: "Warna-warni Ramah", h1: "Yuk, Baca Publikasi!", layout: "grid",
    lead: "Pilih buku statistik yang ingin kamu baca. Setiap jenis punya warnanya sendiri supaya mudah dikenali.",
    css: `.v4{--font:"Trebuchet MS","Segoe UI",system-ui,sans-serif;--head:"Trebuchet MS","Segoe UI",system-ui,sans-serif;--bg:#fff9f1;--top:#fffdf8;--side:#fff3e2;--card:#fff;--field:#ffeed6;--line:#f2dcbc;--ink:#2d2250;--mute:#7a6c99;
--primary:#6d3df0;--on-primary:#fff;--accent:#ec4899;--ring:#6d3df033;--r-s:14px;--r-m:22px;--badge:#efe9ff;--badge-ink:#5b2fd6;--shadow:0 12px 0 -4px #6d3df022,0 16px 30px #6d3df022}
.v4 .logo{background:linear-gradient(135deg,#6d3df0,#ec4899)}.v4 .top{border-bottom:0;box-shadow:0 4px 0 #ffd9a8}
.v4 .hero{background:#ffe9c2;border-radius:28px;padding:26px 30px}.v4 h1{font-weight:800}.v4 .stats li{border:0;background:#fff;box-shadow:0 4px 0 #f6c98a}
.v4 .card{border:3px solid hsl(var(--h) 80% 86%);background:hsl(var(--h) 100% 97%)}.v4 .card:hover{transform:translateY(-5px) rotate(-.4deg)}
.v4 .badge{background:hsl(var(--h) 75% 55%);color:#fff;border-radius:999px;padding:4px 11px}.v4 .cover{border-bottom:3px solid hsl(var(--h) 80% 86%)}
.v4 .btn{border-width:2px;border-radius:999px}.v4 .btn.primary{background:hsl(var(--h) 75% 52%);border-color:hsl(var(--h) 75% 52%)}
.v4 .menu a.on{border-radius:999px}.v4 .chip{border-width:2px}`
  },
  { // 5
    name: "Minimalis Swiss", h1: "Publikasi.", layout: "grid",
    lead: "Arsip statistik Kabupaten Maros. Cepat dicari, jelas dibaca.",
    css: `.v5{--font:"Helvetica Neue",Arial,sans-serif;--head:"Helvetica Neue",Arial,sans-serif;--bg:#fff;--top:#fff;--side:#fff;--card:#fff;--field:#f4f4f2;--line:#111;--ink:#111;--mute:#6b6b66;
--primary:#111;--on-primary:#fff;--accent:#ff4d00;--ring:#ff4d0040;--r-s:0;--r-m:0;--badge:transparent;--badge-ink:#ff4d00;--shadow:none}
.v5 .top,.v5 .side{border-color:#111}.v5 .logo{background:#ff4d00}.v5 .brand-t b{letter-spacing:-.02em}
.v5 h1{font-size:clamp(2.6rem,7vw,5.4rem);font-weight:800;letter-spacing:-.05em;line-height:.95}.v5 .eyebrow{color:#ff4d00}
.v5 .hero{border-bottom:2px solid #111;padding-bottom:22px}.v5 .stats li{border:0;border-left:2px solid #111;padding:0 0 0 14px;background:none}
.v5 .menu a.on{background:#ff4d00}.v5 .menu a{border-bottom:1px solid #e5e5e0}
.v5 .chip{border:1px solid #111;border-radius:0}.v5 .chip.on{background:#111;color:#fff}.v5 .btn{border:1px solid #111}.v5 .btn.primary{background:#111}
.v5 .cards{gap:0;border-top:1px solid #111;border-left:1px solid #111}.v5 .card{border:0;border-right:1px solid #111;border-bottom:1px solid #111;border-radius:0;padding:14px}
.v5 .card:hover{transform:none;background:#fff4ee}.v5 .badge{padding:0;font-size:.68rem;letter-spacing:.12em}
.v5 .cover{aspect-ratio:3/4;border:1px solid #111}.v5 .card h3{font-weight:700;letter-spacing:-.01em}.v5 .body{padding:12px 0 0}
.v5 .pager a{border:1px solid #111}@media (max-width:900px){.v5 .cards.grid{gap:0}}`
  },
];

await mkdir("docs/mockups", { recursive: true });
for (let i = 0; i < V.length; i++) await writeFile(`docs/mockups/desain-${i + 1}.html`, page(i + 1, V[i]));

const idx = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pilih Desain</title>
<style>body{font-family:Segoe UI,system-ui,sans-serif;margin:0;padding:32px clamp(16px,4vw,56px);background:#f4f5f7;color:#16202c}h1{margin:0 0 4px}p{color:#5b6672;margin:0 0 24px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}a{display:block;background:#fff;border:1px solid #dde2e8;border-radius:14px;padding:18px;text-decoration:none;color:inherit}a:hover{box-shadow:0 10px 26px #0002;border-color:#0b5cad}
b{display:block;font-size:1.05rem}small{color:#5b6672}</style></head><body><h1>Pilih tampilan Perpustakaan Digital</h1><p>Buka tiap desain, lalu coba perkecil jendela browser untuk melihat versi HP.</p><div class="g">
${V.map((v, i) => `<a href="desain-${i + 1}.html"><small>Desain ${i + 1}</small><b>${v.name}</b></a>`).join("")}</div></body></html>`;
await writeFile("docs/mockups/index.html", idx);
console.log(`Dibuat 5 desain + index di docs/mockups/ (contoh data: ${shown.length} publikasi)`);
