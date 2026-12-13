// Poster A4 potret "Yuk, Baca Publikasi!" bertema Maros (kupu-kupu Bantimurung, bukit karst, buku = grafik batang).
// Hasil: docs/qr/poster-yuk-baca.html  → ekspor ke PDF/PNG dengan Chrome (lihat README).
// Pakai: node scripts/make-poster.mjs [alamat-situs]
import { mkdir, writeFile } from "node:fs/promises";
import QRCode from "qrcode";

const SITE = (process.argv[2] ?? "https://perpustakaan-digital-bps-maros.vercel.app").replace(/\/$/, "");
const TARGET = `${SITE}/?src=qr`;
const HOST = SITE.replace(/^https?:\/\//, "");

// Koreksi galat tingkat H (30%) supaya logo di tengah QR tetap aman dipindai
const qr = await QRCode.toString(TARGET, { type: "svg", margin: 0, errorCorrectionLevel: "H", color: { dark: "#14202e", light: "#ffffff" } });

const LOGO = "../../public/brand/logo-bps.svg";
const B = "#0093dd", G = "#68b92e", O = "#eb891b", INK = "#14202e";

// Kupu-kupu: [x(mm), y(mm), ukuran(mm), rotasi, warna]
const BUTTERFLIES = [
  [176, 52, 24, -16, O], [192, 84, 13, 14, B], [160, 100, 10, -28, G],
  [190, 126, 9, -10, O], [24, 214, 10, 22, B], [188, 196, 12, -18, G],
];
const WING = (c) => `<path d="M0 0C-8-28-44-42-43-14C-42 4-16 7 0 0Z" fill="${c}"/><path d="M0 0C8-28 44-42 43-14C42 4 16 7 0 0Z" fill="${c}"/><path d="M0 2C-9 9-32 26-23 34C-13 41-4 20 0 2Z" fill="${c}" opacity=".8"/><path d="M0 2C9 9 32 26 23 34C13 41 4 20 0 2Z" fill="${c}" opacity=".8"/><circle cx="-26" cy="-18" r="5" fill="#fff" opacity=".55"/><circle cx="26" cy="-18" r="5" fill="#fff" opacity=".55"/><rect x="-1.8" y="-13" width="3.6" height="38" rx="1.8" fill="${INK}"/><path d="M-1-12C-5-24-10-28-14-29M1-12C5-24 10-28 14-29" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
const bf = BUTTERFLIES.map(([x, y, s, r, c]) =>
  `<svg class="bf" style="left:${x}mm;top:${y}mm;width:${s}mm;height:${s * 0.8}mm;transform:translate(-50%,-50%) rotate(${r}deg);color:${c}" viewBox="-50 -40 100 80">${WING(c)}</svg>`).join("");

// Rak buku = grafik batang (tinggi, warna)
const BOOKS = [[11, B], [15, G], [13, O], [19, B], [16, G], [22, O], [18, B], [25, G], [21, O], [28, B], [24, G], [31, O]];
let bx = 0;
const books = BOOKS.map(([h, c], i) => {
  const w = i % 3 === 1 ? 9 : 10.5, x = bx;
  bx += w + 1.6;
  return `<g transform="translate(${x} ${34 - h})"><rect width="${w}" height="${h}" rx="1.4" fill="${c}"/><rect x="1.6" y="${h * 0.18}" width="${w - 3.2}" height="1.6" rx=".8" fill="#fff" opacity=".75"/><rect x="1.6" y="${h * 0.18 + 3.2}" width="${(w - 3.2) * 0.6}" height="1.2" rx=".6" fill="#fff" opacity=".55"/></g>`;
}).join("");

const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<title>Poster Yuk Baca Publikasi — Perpustakaan Digital BPS Maros</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500;1,9..144,700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Caveat:wght@600;700&display=block" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:210mm;height:297mm;overflow:hidden}
body{background:#f7f2e8}
/* semua isi dikunci di bingkai A4: elemen yang menjorok keluar dipotong, tidak membuat Chrome mengecilkan halaman */
.page{position:relative;width:210mm;height:297mm;overflow:hidden;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:${INK};
  background:radial-gradient(120mm 90mm at 100% 0%,#0093dd1f,transparent 70%),radial-gradient(110mm 90mm at 0% 60%,#eb891b17,transparent 70%),#f7f2e8;
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
/* kertas berpetak halus = kertas grafik statistik */
.grid{position:absolute;inset:0;background-image:radial-gradient(#14202e1a .45mm,transparent .5mm);background-size:6mm 6mm;mask-image:linear-gradient(#000 0 55%,transparent 80%)}
.stripe{position:absolute;left:0;right:0;top:0;height:6mm;background:linear-gradient(90deg,${B} 0 33.3%,${G} 33.3% 66.6%,${O} 66.6%)}
.wm{position:absolute;right:-34mm;top:16mm;width:120mm;opacity:.06;transform:rotate(-10deg)}
.bf{position:absolute;filter:drop-shadow(0 .8mm .8mm #0002)}
header{position:absolute;left:16mm;right:16mm;top:14mm;display:flex;align-items:center;gap:4mm}
header img{width:19mm}
header .org b{display:block;font-size:10.5pt;font-weight:800;letter-spacing:.12em}
header .org span{display:block;font-size:9.5pt;font-weight:600;letter-spacing:.16em;color:#0a69aa}
header .tag{margin-left:auto;font-size:8.5pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:${INK};padding:2.2mm 4mm;border-radius:20mm}
.hero{position:absolute;left:16mm;top:36mm;width:150mm}
.kicker{display:inline-flex;align-items:center;gap:2mm;font-weight:800;font-size:10pt;letter-spacing:.12em;text-transform:uppercase;color:#0a69aa;background:#0093dd1f;padding:1.8mm 3.5mm;border-radius:20mm}
h1{font-family:Fraunces,Georgia,serif;font-weight:700;font-size:52pt;line-height:.95;letter-spacing:-.025em;margin-top:4mm}
h1 em{font-style:italic;font-weight:500;color:#0a69aa;position:relative;display:inline-block}
h1 em svg{position:absolute;left:-2%;bottom:-4mm;width:104%;height:6mm}
h1 .pub{display:block}
.lead{margin-top:5mm;font-size:12.5pt;line-height:1.45;color:#3f4757;max-width:124mm}
.lead b{color:${INK}}
/* kartu QR */
.qrwrap{position:absolute;left:50%;top:134mm;transform:translateX(-50%) rotate(-1.5deg);width:82mm}
.qrcard{position:relative;background:#fff;border-radius:6mm;padding:6.5mm;box-shadow:0 6mm 14mm -5mm #33240d55,0 0 0 .5mm #e4d9c4}
.qrcard .qr svg{display:block;width:100%;height:auto}
.qrcard .center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:15mm;height:15mm;background:#fff;border-radius:3.5mm;display:grid;place-items:center;box-shadow:0 0 0 1.2mm #fff}
.qrcard .center img{width:12mm}
.corner{position:absolute;width:11mm;height:11mm;border:1.6mm solid ${O}}
.c1{left:-3.5mm;top:-3.5mm;border-right:0;border-bottom:0;border-radius:4mm 0 0 0}
.c2{right:-3.5mm;top:-3.5mm;border-left:0;border-bottom:0;border-radius:0 4mm 0 0}
.c3{left:-3.5mm;bottom:-3.5mm;border-right:0;border-top:0;border-radius:0 0 0 4mm}
.c4{right:-3.5mm;bottom:-3.5mm;border-left:0;border-top:0;border-radius:0 0 4mm 0}
.tab{position:absolute;left:50%;top:-8.5mm;transform:translateX(-50%);background:${O};color:#fff;font-weight:800;font-size:11pt;letter-spacing:.16em;padding:2.2mm 6mm;border-radius:3mm 3mm 0 0;white-space:nowrap}
.note{position:absolute;left:10mm;top:150mm;width:44mm;font-family:Caveat,cursive;font-weight:700;font-size:20pt;line-height:1;color:#0a69aa;transform:rotate(-8deg);text-align:center}
.note svg{display:block;width:34mm;height:20mm;margin:1mm 0 0 10mm}
.steps{position:absolute;left:16mm;right:16mm;top:226mm;display:flex;gap:4mm;justify-content:center}
.step{flex:1;display:flex;align-items:center;gap:3mm;background:#fffdf9;border:.4mm solid #e4d9c4;border-radius:4mm;padding:3mm 3.5mm}
.step i{flex:none;width:8.5mm;height:8.5mm;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal;font-weight:800;font-size:12pt}
.step b{display:block;font-size:11pt;line-height:1.1}
.step span{display:block;font-size:8.5pt;color:#6a6252;line-height:1.25;margin-top:.6mm}
/* bawah: bukit karst + rak buku */
.land{position:absolute;left:0;right:0;bottom:0;height:56mm}
.land svg{position:absolute;inset:0;width:100%;height:100%}
.land{z-index:1}
.url{position:absolute;z-index:20;left:0;right:0;margin:0 auto;width:max-content;bottom:6mm;display:flex;align-items:center;gap:3mm;background:#fff;border-radius:20mm;padding:2.4mm 7mm 2.4mm 3mm;box-shadow:0 3mm 8mm -3mm #0006;white-space:nowrap}
.url div{display:flex;flex-direction:column;line-height:1.15}
.url i{flex:none;width:8mm;height:8mm;border-radius:50%;background:${B};display:grid;place-items:center}
.url b{font-size:12.5pt;font-weight:800;letter-spacing:.01em}
.url span{font-size:9pt;color:#6a6252;font-weight:600}
.chips{display:flex;gap:2.5mm;margin-top:5mm}
.chip{font-size:9.5pt;font-weight:700;padding:1.6mm 3.4mm;border-radius:20mm;background:#fff;border:.4mm solid #e4d9c4}
.chip b{font-family:Fraunces,serif;font-size:11pt}
</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <symbol id="bf" viewBox="-50 -40 100 80">
    <path d="M0 0C-8-28-44-42-43-14C-42 4-16 7 0 0Z" fill="currentColor"/>
    <path d="M0 0C8-28 44-42 43-14C42 4 16 7 0 0Z" fill="currentColor"/>
    <path d="M0 2C-9 9-32 26-23 34C-13 41-4 20 0 2Z" fill="currentColor" opacity=".82"/>
    <path d="M0 2C9 9 32 26 23 34C13 41 4 20 0 2Z" fill="currentColor" opacity=".82"/>
    <circle cx="-26" cy="-18" r="5" fill="#fff" opacity=".55"/><circle cx="26" cy="-18" r="5" fill="#fff" opacity=".55"/>
    <rect x="-1.8" y="-13" width="3.6" height="38" rx="1.8" fill="${INK}"/>
    <path d="M-1-12C-5-24-10-28-14-29M1-12C5-24 10-28 14-29" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </symbol>
</defs></svg>
<div class="page">

<div class="grid"></div>
<div class="stripe"></div>
<img class="wm" src="${LOGO}" alt="">

<header>
  <img src="${LOGO}" alt="Logo BPS">
  <div class="org"><b>BADAN PUSAT STATISTIK</b><span>KABUPATEN MAROS</span></div>
  <div class="tag">Perpustakaan Digital</div>
</header>

<section class="hero">
  <span class="kicker">● Gratis untuk semua tamu</span>
  <h1>Yuk, <em>Baca<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M3 14C50 5 120 3 197 9" stroke="${O}" stroke-width="7" fill="none" stroke-linecap="round"/></svg></em><span class="pub">Publikasi!</span></h1>
  <p class="lead">Ratusan buku statistik <b>Kabupaten Maros</b> kini di genggamanmu, dari Maros Dalam Angka sampai PDRB. Baca langsung di HP atau unduh PDF-nya.</p>
  <div class="chips">
    <span class="chip"><b>437</b> publikasi</span>
    <span class="chip"><b>14</b> kecamatan</span>
    <span class="chip"><b>2006–2026</b></span>
  </div>
</section>

<div class="note">scan aku,<br>yuk!<svg viewBox="0 0 120 70"><path d="M8 10C30 60 70 70 110 52" stroke="#0a69aa" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="1 10"/><path d="M96 40 112 52 94 62" stroke="#0a69aa" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>

<div class="qrwrap">
  <div class="qrcard">
    <div class="tab">PINDAI DI SINI</div>
    <span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>
    <div class="qr">${qr}</div>
    <div class="center"><img src="${LOGO}" alt=""></div>
  </div>
</div>

${bf}

<div class="steps">
  <div class="step"><i style="background:${B}">1</i><div><b>Pindai</b><span>Buka kamera HP, arahkan ke kode QR.</span></div></div>
  <div class="step"><i style="background:${G}">2</i><div><b>Pilih</b><span>Cari judul, kecamatan, atau tahun.</span></div></div>
  <div class="step"><i style="background:${O}">3</i><div><b>Baca</b><span>Baca di layar atau unduh PDF.</span></div></div>
</div>

<div class="land">
  <svg viewBox="0 0 210 56" preserveAspectRatio="none" aria-hidden="true">
    <!-- bukit karst berlapis (menara batu kapur khas Maros) -->
    <path d="M0 34 C8 34 9 20 14 19 C19 18 19 32 26 32 C31 32 31 15 37 14 C43 13 42 31 50 31 C57 31 56 22 62 22 C68 22 68 34 76 34 L210 34 L210 56 L0 56Z" fill="#9dc98a" opacity=".55"/>
    <path d="M84 34 C90 34 91 21 96 20 C101 19 101 31 108 31 L210 31 L210 56 L84 56Z" fill="#9dc98a" opacity=".45"/>
    <path d="M0 42 C10 42 12 29 19 28 C27 27 26 40 36 40 C44 40 46 31 53 31 C61 31 60 42 72 42 L210 42 L210 56 L0 56Z" fill="#5fa53a" opacity=".85"/>
    <g transform="translate(66 0)">${books}</g>
    <rect x="62" y="33.6" width="146" height="2.4" rx="1.2" fill="#7a5a32"/>
    <path d="M0 50 C40 47 80 53 120 50 C160 47 190 51 210 49 L210 56 L0 56Z" fill="#3f7f24"/>
  </svg>

</div>
<div class="url"><i><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg></i><div><b>${HOST}</b><span>Bisa juga dibuka di komputer pengunjung</span></div></div>
</div>
</body></html>`;

await mkdir("docs/qr", { recursive: true });
await writeFile("docs/qr/poster-yuk-baca.html", html);
console.log(`QR -> ${TARGET}\nDibuat: docs/qr/poster-yuk-baca.html`);
