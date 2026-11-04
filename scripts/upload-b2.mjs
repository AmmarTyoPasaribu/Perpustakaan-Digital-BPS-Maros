// Upload data/pdf dan data/cover ke bucket Backblaze B2 (S3-compatible).
// Kunci dibaca dari .env.local. Aman dijalankan ulang: objek yang sudah ada dengan ukuran sama dilewati.
// Pakai:  node --env-file=.env.local scripts/upload-b2.mjs [--limit N]
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { readdir, stat, readFile } from "node:fs/promises";
import path from "node:path";

const { B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME, B2_S3_ENDPOINT, B2_REGION } = process.env;
for (const [k, v] of Object.entries({ B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME, B2_S3_ENDPOINT, B2_REGION })) {
  if (!v) { console.error(`Env ${k} kosong. Isi .env.local dulu.`); process.exit(1); }
}
const limitIdx = process.argv.indexOf("--limit");
const LIMIT = limitIdx > 0 ? parseInt(process.argv[limitIdx + 1], 10) : Infinity;
const CONCURRENCY = 4;

const s3 = new S3Client({
  region: B2_REGION,
  endpoint: B2_S3_ENDPOINT,
  credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY },
  // Backblaze belum mendukung checksum otomatis versi baru SDK
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

const ROOT = path.resolve(import.meta.dirname, "..", "data");
const TYPES = { ".pdf": "application/pdf", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" };

const jobs = [];
for (const dir of ["pdf", "cover"]) {
  let files = [];
  try { files = await readdir(path.join(ROOT, dir)); } catch { continue; }
  for (const f of files) {
    if (f.endsWith(".part")) continue; // unduhan belum selesai
    jobs.push({ file: path.join(ROOT, dir, f), key: `${dir}/${f}` });
  }
}

async function alreadyThere(key, size) {
  try {
    const h = await s3.send(new HeadObjectCommand({ Bucket: B2_BUCKET_NAME, Key: key }));
    return h.ContentLength === size;
  } catch { return false; }
}

let up = 0, skipped = 0, failed = 0;
const queue = jobs.slice(0, LIMIT);
async function worker() {
  while (queue.length) {
    const j = queue.shift();
    try {
      const size = (await stat(j.file)).size;
      if (await alreadyThere(j.key, size)) { skipped++; continue; }
      await s3.send(new PutObjectCommand({
        Bucket: B2_BUCKET_NAME, Key: j.key, Body: await readFile(j.file),
        ContentType: TYPES[path.extname(j.file).toLowerCase()] ?? "application/octet-stream",
      }));
      up++;
    } catch (e) {
      failed++;
      console.error(`GAGAL ${j.key}: ${e.name}: ${e.message}`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`Selesai. Terunggah: ${up} | dilewati: ${skipped} | gagal: ${failed} | total kandidat: ${jobs.length}`);
