// Salin worker pdf.js ke public/ agar versinya selalu sama dengan paket pdfjs-dist yang terpasang.
import { copyFile, mkdir } from "node:fs/promises";
await mkdir("public", { recursive: true });
await copyFile("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/pdf.worker.min.mjs");
console.log("pdf.worker.min.mjs disalin ke public/");
