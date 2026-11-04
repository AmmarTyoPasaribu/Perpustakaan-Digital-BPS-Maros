// Buat materi QR code siap cetak di docs/qr/: poster A4 (HTML), QR polos (SVG + PNG).
// Pakai: node scripts/make-qr.mjs [alamat-situs]   (default: alamat produksi di Vercel)
// Lalu ekspor poster ke PDF/PNG dengan Chrome (lihat README) atau cetak langsung dari poster-a4.html.
import { mkdir, writeFile } from "node:fs/promises";
import QRCode from "qrcode";
import sharp from "sharp";

const SITE = (process.argv[2] ?? "https://perpustakaan-digital-bps-maros.vercel.app").replace(/\/$/, "");
const TARGET = `${SITE}/?src=qr`; // ?src=qr membuat kunjungan tercatat "dari QR code" di statistik admin
const HOST = SITE.replace(/^https?:\/\//, "");

const opts = { margin: 2, errorCorrectionLevel: "H", color: { dark: "#14202e", light: "#ffffff" } };
const svg = await QRCode.toString(TARGET, { type: "svg", ...opts });

await mkdir("docs/qr", { recursive: true });
await writeFile("docs/qr/qr-perpustakaan.svg", svg);
await sharp(Buffer.from(svg), { density: 300 }).resize(1600, 1600, { kernel: "nearest" }).png().toFile("docs/qr/qr-perpustakaan.png");

const logo = "../../public/brand/logo-bps.svg";
const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Poster QR Perpustakaan Digital BPS Maros</title>
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0}
html,body{width:210mm;height:297mm}
body{font-family:"Segoe UI",system-ui,sans-serif;color:#14202e;background:#f7f2e8;position:relative;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{height:7mm;background:linear-gradient(90deg,#0093dd 0 33.3%,#68b92e 33.3% 66.6%,#eb891b 66.6%)}
.wm{position:absolute;right:-40mm;top:42mm;width:150mm;opacity:.07}
.wrap{position:relative;height:calc(297mm - 7mm);padding:9mm 16mm 9mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.logo{width:27mm}
.org{margin-top:3mm;font-size:11pt;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#0a69aa}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:500;font-size:40pt;line-height:1.02;letter-spacing:-.02em;margin-top:2mm}
h1 em{color:#0a69aa}
.lead{margin-top:3mm;font-size:13pt;color:#3f4757;max-width:150mm}
.qr{margin-top:6mm;background:#fff;border-radius:9mm;padding:5mm;box-shadow:0 8mm 16mm -8mm #33240d55;border:.6mm solid #e4d9c4}
.qr svg{display:block;width:96mm;height:96mm}
.cta{margin-top:5mm;font-family:Georgia,serif;font-style:italic;font-size:19pt;color:#14202e;white-space:nowrap}
.cta b{color:#0a69aa;font-style:normal;font-weight:600}
.steps{margin-top:6mm;display:flex;gap:6mm;width:100%;justify-content:center}
.step{flex:1;max-width:56mm;background:#fffdf9;border:.4mm solid #e4d9c4;border-radius:5mm;padding:3.5mm 3.5mm}
.step i{display:inline-grid;place-items:center;width:8mm;height:8mm;border-radius:50%;color:#fff;font-style:normal;font-weight:800;font-size:12pt;margin-bottom:2mm}
.step:nth-child(1) i{background:#0093dd}.step:nth-child(2) i{background:#4f9a1f}.step:nth-child(3) i{background:#d9760c}
.step b{display:block;font-size:12pt}
.step span{font-size:9.5pt;color:#6a6252;line-height:1.35;display:block;margin-top:1mm}
.foot{margin-top:auto;padding-top:4mm;font-size:11pt;color:#6a6252}
.foot b{display:block;font-size:15pt;color:#14202e;letter-spacing:.01em}
</style></head><body>
<div class="bar"></div>
<img class="wm" src="${logo}" alt="">
<div class="wrap">
  <img class="logo" src="${logo}" alt="Logo BPS">
  <div class="org">BPS Kabupaten Maros</div>
  <h1>Perpustakaan <em>Digital</em></h1>
  <p class="lead">Baca dan unduh buku serta publikasi statistik Kabupaten Maros langsung dari HP-mu. Gratis.</p>
  <div class="qr">${svg}</div>
  <p class="cta">Pindai dengan kamera HP untuk <b>mulai membaca</b></p>
  <div class="steps">
    <div class="step"><i>1</i><b>Pindai</b><span>Arahkan kamera HP ke kode QR di atas.</span></div>
    <div class="step"><i>2</i><b>Pilih</b><span>Cari judul atau saring menurut jenis, tahun, dan wilayah.</span></div>
    <div class="step"><i>3</i><b>Baca</b><span>Baca langsung di layar atau unduh PDF-nya.</span></div>
  </div>
  <div class="foot"><b>${HOST}</b>Tersedia juga di komputer pengunjung di kantor ini.</div>
</div>
</body></html>`;
await writeFile("docs/qr/poster-a4.html", html);
console.log(`QR mengarah ke: ${TARGET}\nDibuat: docs/qr/qr-perpustakaan.svg, qr-perpustakaan.png, poster-a4.html`);
