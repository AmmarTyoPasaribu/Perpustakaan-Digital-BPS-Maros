"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { presignPdf, savePublication, type SaveState } from "./actions";

export type FormPub = {
  id: string;
  title: string;
  abstract: string | null;
  year: number | null;
  release_date: string | null;
  region: string;
  type_id: number | null;
  issn: string | null;
  catalog_number: string | null;
  pdf_key: string | null;
  pdf_size_bytes: number | null;
  cover_key: string | null;
  coverPreview: string | null;
};

type Props = {
  pub?: FormPub;
  types: { id: number; name: string }[];
  regions: string[];
};

const mb = (n: number) => `${(n / 1048576).toFixed(1).replace(".", ",")} MB`;

export function PubForm({ pub, types, regions }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePublication, undefined);

  // PDF baru: diunggah langsung ke Backblaze lewat URL bertanda tangan, lalu kuncinya dikirim bersama form
  const [newKey, setNewKey] = useState("");
  const [size, setSize] = useState<number | null>(pub?.pdf_size_bytes ?? null);
  const [pct, setPct] = useState(0);
  const [up, setUp] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [upMsg, setUpMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPdf(file: File | undefined) {
    if (!file) return;
    setNewKey("");
    if (file.type !== "application/pdf") { setUp("error"); setUpMsg("Berkas harus PDF."); return; }
    if (file.size > 100 * 1024 * 1024) { setUp("error"); setUpMsg("Ukuran PDF maksimal 100 MB."); return; }
    setUp("uploading"); setPct(0); setUpMsg("");
    const p = await presignPdf(file.size, file.type);
    if ("error" in p) { setUp("error"); setUpMsg(p.error); return; }
    await new Promise<void>((resolve) => {
      const x = new XMLHttpRequest();
      x.open("PUT", p.url);
      x.setRequestHeader("Content-Type", "application/pdf");
      x.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
      x.onload = () => {
        if (x.status >= 200 && x.status < 300) { setNewKey(p.key); setSize(file.size); setUp("done"); setPct(100); }
        else { setUp("error"); setUpMsg(`Unggah gagal (HTTP ${x.status}). Coba lagi.`); }
        resolve();
      };
      x.onerror = () => { setUp("error"); setUpMsg("Unggah gagal. Periksa koneksi, lalu coba lagi."); resolve(); };
      x.send(file);
    });
  }

  const busy = pending || up === "uploading";

  return (
    <form action={action} className="panel">
      {state?.error && <div className="msg err" role="alert">{state.error}</div>}
      {pub && <input type="hidden" name="id" value={pub.id} />}
      <input type="hidden" name="pdf_key" value={newKey} />
      <input type="hidden" name="old_pdf_key" value={pub?.pdf_key ?? ""} />
      <input type="hidden" name="pdf_size_bytes" value={size ?? ""} />
      <input type="hidden" name="old_cover_key" value={pub?.cover_key ?? ""} />

      <div className="form">
        <div className="field full">
          <label htmlFor="title">Judul *</label>
          <input id="title" name="title" className="input" defaultValue={pub?.title} required maxLength={300} />
        </div>

        <div className="field">
          <label htmlFor="type_id">Jenis publikasi</label>
          <select id="type_id" name="type_id" defaultValue={pub?.type_id ?? ""}>
            <option value="">— Tanpa jenis —</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="region">Wilayah</label>
          <input id="region" name="region" className="input" list="regions" defaultValue={pub?.region ?? "Kabupaten Maros"} />
          <datalist id="regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
          <small>Pilih dari daftar atau ketik wilayah baru.</small>
        </div>

        <div className="field">
          <label htmlFor="year">Tahun terbit</label>
          <input id="year" name="year" type="number" min={1900} max={2100} className="input" defaultValue={pub?.year ?? new Date().getFullYear()} />
        </div>
        <div className="field">
          <label htmlFor="release_date">Tanggal rilis</label>
          <input id="release_date" name="release_date" type="date" className="input" defaultValue={pub?.release_date ?? ""} />
        </div>

        <div className="field">
          <label htmlFor="issn">ISSN</label>
          <input id="issn" name="issn" className="input" defaultValue={pub?.issn ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="catalog_number">Nomor katalog</label>
          <input id="catalog_number" name="catalog_number" className="input" defaultValue={pub?.catalog_number ?? ""} />
        </div>

        <div className="field full">
          <label htmlFor="abstract">Abstrak</label>
          <textarea id="abstract" name="abstract" rows={6} defaultValue={pub?.abstract ?? ""} />
        </div>

        <div className="field">
          <label htmlFor="pdf">Berkas PDF {pub?.pdf_key ? "(ganti)" : ""}</label>
          <input id="pdf" ref={fileRef} type="file" accept="application/pdf" className="input" onChange={(e) => onPdf(e.target.files?.[0])} />
          <small>
            {pub?.pdf_key && up === "idle" && `PDF saat ini: ${size ? mb(size) : "tersimpan"}. Biarkan kosong bila tidak diganti. `}
            Maksimal 100 MB.
          </small>
          {up !== "idle" && (
            <>
              <div className="bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
              <small role="status" style={{ color: up === "error" ? "#b3261e" : undefined }}>
                {up === "uploading" && `Mengunggah… ${pct}%`}
                {up === "done" && `PDF terunggah (${size ? mb(size) : ""}). Klik Simpan untuk menerapkan.`}
                {up === "error" && upMsg}
              </small>
            </>
          )}
        </div>
        <div className="field">
          <label htmlFor="cover">Cover {pub?.cover_key ? "(ganti)" : ""}</label>
          <input id="cover" name="cover" type="file" accept="image/*" className="input" />
          <small>Gambar JPG/PNG/WebP, maksimal 4 MB. Disarankan rasio potret (3:4).</small>
          {pub?.coverPreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pub.coverPreview} alt="Cover saat ini" style={{ width: 90, marginTop: 8, borderRadius: 8, border: "2px solid var(--line)" }} />
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <button type="submit" className="btn solid" disabled={busy} style={{ flex: "none", padding: "11px 26px" }}>
          {pending ? "Menyimpan…" : up === "uploading" ? "Menunggu unggahan…" : "Simpan"}
        </button>
        <Link href="/admin" className="btn plain" style={{ flex: "none", padding: "11px 22px" }}>Batal</Link>
      </div>
    </form>
  );
}
