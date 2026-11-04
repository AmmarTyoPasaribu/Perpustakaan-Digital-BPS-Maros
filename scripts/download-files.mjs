// Unduh PDF + cover semua publikasi ke folder proyek (bukan drive C).
// Hasil: data/pdf/<pub_id>.pdf, data/cover/<pub_id>.<ext>, data/download-log.json
// Aman dijalankan ulang: file valid yang sudah ada dilewati.
// Jalankan: node scripts/download-files.mjs
import { readFile, writeFile, mkdir, stat, rename, unlink } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, ".."); // folder proyek
const PDF_DIR = path.join(ROOT, "data", "pdf");
const COVER_DIR = path.join(ROOT, "data", "cover");
const CONCURRENCY = 4;
const DELAY_MS = 0;
const UA = "Mozilla/5.0 (perpustakaan-digital-bps-maros downloader)";

await mkdir(PDF_DIR, { recursive: true });
await mkdir(COVER_DIR, { recursive: true });
const pubs = JSON.parse(await readFile(path.join(ROOT, "data", "publications.json"), "utf8"));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = async (p) => { try { return (await stat(p)).size > 0; } catch { return false; } };

function detectImageExt(head) {
  // bandingkan sebagai latin1 supaya byte 0x89 (PNG) tidak rusak oleh decoding UTF-8
  const s = head.toString("latin1");
  if (head[0] === 0xff && head[1] === 0xd8) return "jpg";
  if (s.startsWith("\x89PNG")) return "png";
  if (s.startsWith("RIFF") && s.slice(8, 12) === "WEBP") return "webp";
  if (s.startsWith("GIF")) return "gif";
  return null;
}

// Server BPS membatasi kecepatan per koneksi (~25 KB/s) dan tidak mendukung Range/resume,
// jadi kita pakai banyak koneksi paralel + batalkan koneksi yang macet (tanpa data > IDLE_MS).
const IDLE_MS = 60_000;
async function download(url, tmpPath) {
  const ac = new AbortController();
  let timer = setTimeout(() => ac.abort(), IDLE_MS);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: ac.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const src = Readable.fromWeb(res.body);
    src.on("data", () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), IDLE_MS); });
    await pipeline(src, createWriteStream(tmpPath), { signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function head(p, n = 12) {
  const { open } = await import("node:fs/promises");
  const fh = await open(p, "r");
  const buf = Buffer.alloc(n);
  await fh.read(buf, 0, n, 0);
  await fh.close();
  return buf;
}

async function getPdf(pub) {
  const final = path.join(PDF_DIR, `${pub.pub_id}.pdf`);
  if (await exists(final)) return "skip";
  const tmp = final + ".part";
  await download(pub.pdf, tmp);
  if ((await head(tmp, 5)).toString() !== "%PDF-") { await unlink(tmp); throw new Error("bukan file PDF"); }
  await rename(tmp, final);
  return "ok";
}

async function getCover(pub) {
  for (const ext of ["jpg", "png", "webp", "gif"]) {
    if (await exists(path.join(COVER_DIR, `${pub.pub_id}.${ext}`))) return "skip";
  }
  const tmp = path.join(COVER_DIR, `${pub.pub_id}.part`);
  await download(pub.cover, tmp);
  const ext = detectImageExt(await head(tmp));
  if (!ext) { await unlink(tmp); throw new Error("bukan gambar"); }
  await rename(tmp, path.join(COVER_DIR, `${pub.pub_id}.${ext}`));
  return "ok";
}

async function withRetry(fn, tries = 3) {
  let err;
  for (let i = 1; i <= tries; i++) {
    try { return await fn(); } catch (e) { err = e; await sleep(1500 * i); }
  }
  throw err;
}

// Tautan unduhan BPS bertoken dan kedaluwarsa. Selama unduhan berjalan, daftar di-refresh
// berkala lewat scrape-list.mjs, dan tiap file memakai tautan terbaru dari data/publications.json.
const REFRESH_MS = 4 * 60_000;
const { spawn } = await import("node:child_process");
function refreshList() {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(ROOT, "scripts", "scrape-list.mjs")], { cwd: ROOT, stdio: "ignore" });
    p.on("exit", resolve);
  });
}
async function freshPub(id, fallback) {
  for (let i = 0; i < 3; i++) {
    try {
      const list = JSON.parse(await readFile(path.join(ROOT, "data", "publications.json"), "utf8"));
      return list.find((x) => x.pub_id === id) ?? fallback;
    } catch { await sleep(300); }
  }
  return fallback;
}
await refreshList(); // mulai dengan tautan segar
const refresher = setInterval(refreshList, REFRESH_MS);

const failures = [];
let done = 0, downloaded = 0;
const queue = pubs.filter((p) => p.pdf || p.cover);

async function worker() {
  while (queue.length) {
    const item = queue.shift();
    const pub = await freshPub(item.pub_id, item);
    for (const [kind, fn, url] of [["pdf", getPdf, pub.pdf], ["cover", getCover, pub.cover]]) {
      if (!url) continue;
      try {
        const r = await withRetry(() => fn(pub));
        if (r === "ok") { downloaded++; await sleep(DELAY_MS); }
      } catch (e) {
        failures.push({ pub_id: pub.pub_id, title: pub.title, kind, error: String(e.message ?? e) });
      }
    }
    done++;
    if (done % 20 === 0) console.log(`${done}/${pubs.length} publikasi diproses (${downloaded} file baru, ${failures.length} gagal)`);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
clearInterval(refresher);
await writeFile(path.join(ROOT, "data", "download-log.json"), JSON.stringify({ finished: new Date().toISOString(), failures }, null, 2));
console.log(`\nSelesai. File baru: ${downloaded} | gagal: ${failures.length}`);
if (failures.length) console.log(failures.slice(0, 10));
