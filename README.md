# Perpustakaan Digital BPS Kabupaten Maros

Website perpustakaan digital untuk tamu kantor BPS Kabupaten Maros: tamu memindai QR code, lalu menelusuri, membaca, dan
mengunduh ±437 buku dan publikasi statistik. Tersedia area admin untuk menambah, mengubah, dan menghapus publikasi.

## Teknologi
- **Next.js 16** (App Router) + TypeScript, pembaca PDF dengan **pdf.js**
- **Supabase**: database Postgres (RLS), login admin, penyimpanan cover (bucket publik `covers`)
- **Backblaze B2**: penyimpanan PDF (bucket Private, diakses lewat URL bertanda tangan)
- Deploy: **Vercel**

## Menjalankan di komputer sendiri
```bash
npm install                      # juga menyalin worker pdf.js ke public/
cp .env.example .env.local       # lalu isi nilainya
npm run dev                      # http://localhost:3000
```

Database: jalankan isi [supabase/schema.sql](supabase/schema.sql) di Supabase → SQL Editor (aman dijalankan ulang).

## Skrip data (`scripts/`)
| Skrip | Fungsi |
|---|---|
| `scrape-list.mjs` | Ambil daftar publikasi BPS (metadata, tautan PDF/cover) ke `data/publications.json`. Mencari ID server action BPS secara otomatis. |
| `download-files.mjs` | Unduh PDF dan cover. Tautan BPS bertoken dan cepat kedaluwarsa, jadi daftar di-refresh tiap 4 menit. |
| `render-pdf-covers.py` | Render halaman 1 tiap PDF menjadi cover (jalankan dengan `.venv-pdf` dan `python -I`). |
| `upload-b2.mjs` | Unggah PDF ke Backblaze. |
| `upload-covers.mjs` | Buat thumbnail WebP dan unggah ke Supabase Storage. |
| `import-supabase.mjs` | Impor metadata ke tabel `publications` (`--dry` untuk uji). |
| `fix-regions.mjs` | Rapikan nama wilayah/kecamatan. |
| `set-b2-cors.mjs` | Atur CORS bucket Backblaze (`node --env-file=.env.local scripts/set-b2-cors.mjs https://alamat-situs,http://localhost:3000`). |
| `make-qr.mjs` | Buat QR code dan poster A4 siap cetak di `docs/qr/` (alamat situs sebagai argumen, `?src=qr` ditambahkan otomatis). |

Jalankan dengan `node --env-file=.env.local scripts/<nama>.mjs`.

## Situs & QR code
Situs produksi: https://perpustakaan-digital-bps-maros.vercel.app
Materi cetak QR ada di [docs/qr/](docs/qr/): `poster-a4.pdf`, `poster-a4.png`, `qr-perpustakaan.svg/png`.

## Jika situs error 500 / data kosong
Penyebab paling mungkin: **proyek Supabase gratis dijeda otomatis** setelah 7 hari tanpa aktivitas (alamat `*.supabase.co` tidak lagi
ditemukan). Pulihkan: dashboard Supabase → pilih proyek → **Restore project** (data tetap utuh, bisa dipulihkan dalam 90 hari).
Pencegahan: `vercel.json` menjadwalkan `GET /api/health` tiap hari (Vercel Cron) yang membaca database. Cek manual: buka
`/api/health` (harus `{"ok":true}`) atau jalankan `node --env-file=.env.local scripts/check-b2.mjs` untuk menguji Backblaze.

## Catatan penting
- **Kuota gratis Backblaze** dibatasi per hari (unduhan dan transaksi Class B). Jangan menjalankan skrip yang memeriksa banyak
  file berulang kali. Cover sengaja dilayani dari Supabase Storage, bukan Backblaze.
- Akun admin: tambahkan pengguna di Supabase Auth, lalu daftarkan `user_id`-nya di tabel `admins`.
- Dokumen kebutuhan produk: [docs/PRD.md](docs/PRD.md). Contoh desain awal: [docs/mockups/](docs/mockups/index.html).
- Hak cipta publikasi ada pada BPS. Logo BPS: Wikimedia Commons (domain publik).
