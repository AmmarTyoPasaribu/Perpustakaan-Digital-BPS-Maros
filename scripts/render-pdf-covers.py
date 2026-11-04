"""Render halaman 1 setiap PDF di data/pdf menjadi gambar PNG (lebar 720 px) di data/pdfcover/.

Jalankan dengan interpreter terisolasi (PDF adalah data tak tepercaya):
    .venv-pdf/Scripts/python.exe -I scripts/render-pdf-covers.py
Aman dijalankan ulang: hasil yang sudah ada dilewati.
"""
import json
import sys
from pathlib import Path

import fitz  # PyMuPDF

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "data" / "pdf"
OUT_DIR = ROOT / "data" / "pdfcover"
WIDTH = 720
OUT_DIR.mkdir(parents=True, exist_ok=True)

ok = skipped = 0
failed = []
files = sorted(PDF_DIR.glob("*.pdf"))
for i, pdf in enumerate(files, 1):
    out = OUT_DIR / f"{pdf.stem}.png"
    if out.exists() and out.stat().st_size > 0:
        skipped += 1
        continue
    try:
        with fitz.open(pdf) as doc:
            if doc.page_count == 0:
                raise ValueError("PDF tanpa halaman")
            page = doc[0]
            scale = WIDTH / page.rect.width
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
            pix.save(out)
        ok += 1
    except Exception as e:  # noqa: BLE001
        failed.append({"pub_id": pdf.stem, "error": str(e)})
    if i % 50 == 0:
        print(f"{i}/{len(files)} (baru {ok}, dilewati {skipped}, gagal {len(failed)})", flush=True)

(ROOT / "data" / "pdfcover-log.json").write_text(json.dumps({"failed": failed}, indent=2), encoding="utf-8")
print(f"Selesai. Baru: {ok} | dilewati: {skipped} | gagal: {len(failed)} | total PDF: {len(files)}")
if failed:
    print(failed[:5])
sys.exit(0)
