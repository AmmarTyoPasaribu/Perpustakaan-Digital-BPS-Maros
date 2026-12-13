// Uji cepat: apakah PDF bisa dibaca dari Backblaze lewat URL bertanda tangan (dan kuota harian belum habis).
// Pakai: node --env-file=.env.local scripts/check-b2.mjs [pdf/<nama>.pdf]
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { readdirSync } from "node:fs";

const e = process.env;
const key = process.argv[2] ?? `pdf/${readdirSync("data/pdf").find((f) => f.endsWith(".pdf"))}`;
const s3 = new S3Client({
  region: e.B2_REGION,
  endpoint: e.B2_S3_ENDPOINT,
  credentials: { accessKeyId: e.B2_KEY_ID, secretAccessKey: e.B2_APPLICATION_KEY },
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});
const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: e.B2_BUCKET_NAME, Key: key }), { expiresIn: 300 });
const r = await fetch(url, { headers: { Range: "bytes=0-4095" } });
const b = Buffer.from(await r.arrayBuffer());
const isPdf = b.slice(0, 5).toString("latin1") === "%PDF-";
console.log(`${key}\nBackblaze: HTTP ${r.status} | ${r.headers.get("content-type")} | ${b.length} B | tanda PDF: ${isPdf ? "ya" : "tidak"}`);
if (r.status >= 400) console.log(b.toString().slice(0, 300));
process.exit(r.status < 400 && isPdf ? 0 : 1);
