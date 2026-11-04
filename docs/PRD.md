# PRD — Perpustakaan Digital BPS Kabupaten Maros

Versi: 0.1 (draft) · Tanggal: 2026-11-04 · Status: menunggu review

## 1. Latar Belakang
BPS Kabupaten Maros memiliki ±438 buku dan publikasi di https://maroskab.bps.go.id/id/publication. Tamu yang datang ke kantor belum punya cara mudah untuk menelusuri dan membaca koleksi ini. Produk ini adalah website perpustakaan digital yang dibuka tamu lewat **scan QR code** di kantor, atau lewat **PC pengunjung** di kantor.

## 2. Tujuan
1. Tamu dapat menemukan, membaca, dan mengunduh publikasi BPS Maros dalam kurang dari 1 menit setelah scan QR.
2. Admin BPS dapat mengelola koleksi (tambah, edit, hapus) tanpa bantuan developer.
3. Seluruh 438 publikasi dari situs BPS ter-migrasi ke database sendiri.

Bukan tujuan (MVP): login untuk tamu, peminjaman fisik, komentar, rekomendasi berbasis AI.

## 3. Pengguna
| Pengguna | Perangkat | Kebutuhan utama |
|---|---|---|
| Tamu | HP (via QR), PC kantor | Cari, filter, urutkan, baca, unduh |
| Admin BPS | Desktop | Login, CRUD publikasi, lihat statistik, sinkronisasi dari BPS |

## 4. Fitur

### 4.1 Sisi Publik
- **Beranda/Katalog:** grid kartu publikasi (cover, judul, tahun, jenis). Pagination atau infinite scroll.
- **Pencarian teks:** judul, abstrak, nomor katalog/ISSN/publikasi.
- **Sortir:** terbaru–terlama, tahun naik/turun, abjad A–Z / Z–A, terpopuler (jumlah dibaca/diunduh).
- **Filter:** tahun terbit, tema/subjek, jenis publikasi (mis. Kabupaten Maros Dalam Angka, Statistik Daerah, Indikator, dll.), bisa dikombinasikan. Filter tetap tersimpan di URL agar bisa dibagikan.
- **Detail publikasi:** cover, judul, abstrak, metadata (tahun, nomor katalog, ISSN, jumlah halaman, ukuran file, tanggal rilis), tombol **Baca Online** dan **Unduh PDF**.
- **Pembaca PDF online:** viewer di dalam web, responsif di mobile.
- **Tema gelap/terang** (mengikuti sistem, bisa diubah manual).
- **Layout responsif:**
  - Desktop: **sidebar kiri** untuk navigasi dan filter, navbar atas, footer.
  - Mobile: navbar atas + menu drawer/bottom navigation, filter dalam bottom sheet, footer ringkas.
- Halaman statis: Tentang perpustakaan, panduan penggunaan, kontak BPS Maros.

### 4.2 Sisi Admin
- **Login** email + password (Supabase Auth), satu role admin, beberapa akun. Tidak ada registrasi publik.
- **CRUD publikasi:** tambah, edit, hapus; upload cover dan PDF; isi metadata.
- **CRUD master data:** kategori/tema dan jenis publikasi.
- **Statistik:** total kunjungan, buku paling banyak dibaca dan diunduh, tren per periode (harian/mingguan/bulanan).
- **Sinkronisasi dari BPS:** admin menekan tombol "Sync" untuk mendeteksi publikasi baru di situs BPS, melihat pratinjau, lalu mengimpor yang dipilih. Publikasi yang sudah ada tidak ditimpa tanpa konfirmasi.

**Aturan sync (disepakati):**
- Sync hanya **menambah** item baru (dibandingkan lewat `pub_id`).
- Jika `updt_date` di BPS lebih baru dari yang kita simpan, item ditandai **"ada pembaruan di BPS"**. Admin memilih menimpa atau tidak.
- `pub_id` yang sengaja dihapus admin disimpan di tabel `deleted_publications` agar tidak muncul lagi sebagai "baru" di pratinjau.
- Urutan impor per item: unduh PDF dan cover → upload ke R2 → baru buat record di database. Impor dijalankan satu item per request karena batas waktu Vercel.
- Jenis publikasi diturunkan dari pola judul ("Dalam Angka", "Kecamatan", "PDRB", dll.); tema subjek diisi admin karena data BPS kosong.

### 4.3 QR Code
- QR mengarah ke URL produksi (mis. `/?src=qr`) untuk membedakan kunjungan dari QR dan dari PC kantor.
- Admin/developer menghasilkan file QR siap cetak (PNG/SVG) untuk poster.

## 5. Data Model (usulan)
- `publications`: id, title, slug, abstract, catalog_number, publication_number, issn, release_date, year, page_count, file_size, cover_url, pdf_url, pdf_source (`r2` | `supabase` | `bps_link`), source_url (halaman BPS asal), type_id, view_count, download_count, created_at, updated_at
- `publication_types`: id, name, slug
- `themes`: id, name, slug
- `publication_themes`: publication_id, theme_id
- `visit_events`: id, publication_id (nullable), event (`visit`|`read`|`download`), source (`qr`|`kiosk`|`web`), created_at
- Admin: memakai `auth.users` bawaan Supabase, hak akses lewat Row Level Security.

Field di atas harus dicek dengan struktur halaman BPS yang sebenarnya pada tahap scraping.

## 6. Migrasi Data (scraping)
1. Crawl daftar publikasi (±438 item, semua halaman) dan halaman detail masing-masing.
2. Ambil metadata, cover, dan tautan PDF.
3. **Hitung total ukuran seluruh PDF dulu** (HEAD request) sebelum mengunduh, lalu putuskan strategi penyimpanan (lihat 7).
4. Unduh PDF dan cover dengan jeda wajar antar request (rate limit sopan), lalu simpan log item yang gagal.
5. Validasi: jumlah item = 438, tidak ada file rusak, cover dan PDF terhubung ke record yang benar.

Catatan: gunakan hanya untuk publikasi milik BPS yang memang dipublikasikan publik, dan sebutkan sumber aslinya di halaman detail.

## 7. Arsitektur & Penyimpanan PDF

| Komponen | Pilihan |
|---|---|
| Frontend | Next.js (App Router) + Tailwind, di-host di **Vercel** |
| Database & Auth | **Supabase** (Postgres, Auth, RLS) |
| Penyimpanan PDF | **Backblaze B2** (bucket Private, akses lewat URL bertanda tangan). Total PDF 1,4 GB. Keputusan final: R2 butuh kartu, Supabase Storage (1 GB) tidak muat |
| Penyimpanan cover | **Supabase Storage** (bucket publik `covers`, thumbnail WebP 480/720 px, di-cache CDN). Cover diambil dari **halaman 1 PDF** karena cover BPS untuk publikasi lama hanya 110 px |

**Catatan kuota gratis Backblaze:** transaksi Class B dan bandwidth unduhan dibatasi per hari (reset tengah malam UTC). Cover sengaja tidak dilayani dari Backblaze supaya kuota hanya terpakai untuk pembacaan/unduhan PDF.

Opsi penyimpanan PDF:
- **A. Cloudflare R2:** 10 GB gratis, tanpa biaya egress. Cocok bila total lebih dari ±800 MB.
- **B. Supabase Storage:** 1 GB gratis dan maks. 50 MB per file. Hanya cocok bila total PDF jauh di bawah 1 GB.
- **C. Link ke PDF asli BPS:** tanpa biaya penyimpanan, tapi bergantung pada situs BPS dan admin tidak bisa upload PDF sendiri.
- **Tidak boleh:** menyimpan PDF di repo/kode. Repo menjadi berat dan terkena batas ukuran deploy Vercel.

Aturan keputusan: total < ±700 MB → B. Total ≥ ±700 MB → A. Jika tidak ingin kelola storage → C. (Batas gratis perlu diverifikasi ulang di halaman harga masing-masing layanan saat implementasi.)

Abstraksi: akses file lewat satu lapisan (`pdf_url` + `pdf_source`) agar storage bisa dipindah tanpa mengubah UI.

## 8. Kebutuhan Non-Fungsional
- **Responsif:** mobile-first, diuji di lebar 360 px sampai layar PC.
- **Performa:** halaman katalog dimuat < 2 detik di 4G; cover dioptimasi (`next/image`, ukuran thumbnail); PDF dimuat bertahap.
- **Aksesibilitas:** kontras memadai di kedua tema, navigasi keyboard, label yang jelas.
- **Keamanan:** RLS Supabase (publik hanya baca, tulis hanya admin), rute `/admin` terproteksi, validasi upload (tipe dan ukuran file), tidak ada kunci rahasia di klien.
- **Privasi:** statistik anonim, tanpa data pribadi tamu.
- **Bahasa:** Indonesia.
- **Biaya:** target Rp0 pada tier gratis.

## 9. Metrik Keberhasilan
- 438 dari 438 publikasi termigrasi dan bisa dibuka.
- Waktu dari scan QR sampai buku terbuka < 1 menit.
- Admin berhasil menambah satu publikasi baru tanpa bantuan developer.
- Skor Lighthouse mobile ≥ 85 (Performance dan Accessibility).

## 10. Rencana Tahapan
1. **Riset & scraping:** analisis struktur situs BPS, hitung ukuran total PDF, putuskan storage.
2. **Setup:** proyek Next.js, Supabase, skema DB, RLS, Auth.
3. **Migrasi data:** impor metadata, cover, dan PDF.
4. **UI publik:** layout (sidebar, navbar, footer), katalog, pencarian, filter, sortir, detail, viewer PDF, tema.
5. **Admin:** login, CRUD publikasi dan master data, upload.
6. **Statistik dan sync BPS.**
7. **QR code, pengujian, deploy ke Vercel, serah terima ke admin BPS.**

## 11. Risiko
| Risiko | Dampak | Mitigasi |
|---|---|---|
| Total PDF melebihi kuota gratis | Tidak muat di Supabase | Pakai R2 atau link ke BPS |
| Struktur situs BPS berubah / ada pembatasan scraping | Sync gagal | Parser terisolasi, log error, fallback input manual |
| Metadata BPS tidak lengkap (tema, abstrak) | Filter tema kurang akurat | Admin melengkapi manual, beri tema default |
| Proyek Supabase gratis dijeda bila tidak aktif | Situs tidak bisa diakses | Ping berkala atau pertimbangkan upgrade |
| Tamu membuka dari jaringan lambat | PDF besar lama dimuat | Viewer memuat bertahap, tampilkan ukuran file, ada opsi unduh |

## 12. Pertanyaan Terbuka
Sudah dijawab:
- Mode kiosk: tidak diperlukan.
- Identitas visual: sementara mengikuti warna BPS. Nanti dibuat 5 alternatif tampilan untuk dipilih.
- Izin: pengembang adalah pegawai magang di BPS Maros, sehingga proyek dikerjakan dari dalam instansi. Sebaiknya tetap ada persetujuan dari pembimbing/atasan.

Masih terbuka:
- Siapa saja akun admin awal?
- Domain yang dipakai (subdomain Vercel atau domain khusus)?
