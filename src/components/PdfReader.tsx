"use client";
import Link from "next/link";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { getProgress, saveProgress } from "@/lib/reading";

type Phase = { name: "loading"; pct: number } | { name: "ready" } | { name: "error"; title: string; detail: string };

type Props = {
  url: string;
  slug: string;
  title: string;
  coverKey: string | null;
  hue: number;
  backHref: string;
  downloadHref: string;
  initialPage?: number;
};

/**
 * Pembaca PDF berbasis pdf.js: jalan di semua browser (termasuk HP), memuat berkas SEKALI
 * (hemat kuota penyimpanan), hanya menggambar halaman yang terlihat, dan mengingat halaman terakhir.
 */
export function PdfReader({ url, slug, title, coverKey, hue, backHref, downloadHref, initialPage }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>({ name: "loading", pct: 0 });
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [ratio, setRatio] = useState(1.414);
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [boxW, setBoxW] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState(0);
  const [resume, setResume] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const jumped = useRef(false);

  // ---- muat dokumen ----
  useEffect(() => {
    let cancelled = false;
    let task: { destroy: () => Promise<void> } | undefined;
    setPhase({ name: "loading", pct: 0 });
    setDoc(null);
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const t = pdfjs.getDocument({ url, disableRange: true, disableStream: true });
        task = t;
        t.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (!cancelled) setPhase({ name: "loading", pct: total ? Math.round((loaded / total) * 100) : 0 });
        };
        const d = await t.promise;
        const p1 = await d.getPage(1);
        const vp = p1.getViewport({ scale: 1 });
        if (cancelled) return;
        setRatio(vp.height / vp.width);
        setDoc(d);
        setPhase({ name: "ready" });
      } catch (e) {
        if (cancelled) return;
        const err = e as { status?: number };
        if (err.status === 403) {
          setPhase({ name: "error", title: "Berkas sedang tidak bisa dibuka", detail: "Penyimpanan berkas sedang membatasi akses harian. Silakan coba lagi nanti, atau minta bantuan petugas." });
        } else if (err.status === 404) {
          setPhase({ name: "error", title: "Berkas tidak ditemukan", detail: "Berkas PDF publikasi ini tidak tersedia." });
        } else {
          setPhase({ name: "error", title: "PDF gagal dimuat", detail: "Periksa koneksi internet lalu coba lagi." });
        }
      }
    })();
    return () => {
      cancelled = true;
      void task?.destroy();
    };
  }, [url, attempt]);

  // ---- lebar area baca ----
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback((n: number, smooth = true) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-page="${n}"]`);
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 12, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // ---- lompat ke halaman awal (?hal=) atau tawarkan lanjut baca ----
  useEffect(() => {
    if (!doc || boxW === 0 || jumped.current) return;
    jumped.current = true;
    const start = initialPage && initialPage > 1 ? Math.min(initialPage, doc.numPages) : 0;
    if (start) requestAnimationFrame(() => goTo(start, false));
    else {
      const saved = getProgress(slug);
      if (saved && saved.page > 1 && saved.page <= doc.numPages) setResume(saved.page);
    }
  }, [doc, boxW, initialPage, slug, goTo]);

  // ---- halaman aktif (yang melewati tengah layar) ----
  useEffect(() => {
    if (!doc || !scroller.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) setPage(Number((en.target as HTMLElement).dataset.page));
      },
      { root: scroller.current, rootMargin: "-45% 0px -45% 0px" },
    );
    scroller.current.querySelectorAll("[data-page]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [doc, zoom, boxW]);

  useEffect(() => setPageInput(String(page)), [page]);

  // ---- simpan progres baca (di perangkat ini) ----
  useEffect(() => {
    if (!doc) return;
    const t = setTimeout(() => saveProgress({ slug, title, cover_key: coverKey, hue, page, total: doc.numPages }), 600);
    return () => clearTimeout(t);
  }, [doc, page, slug, title, coverKey, hue]);

  // ---- bilah progres gulir ----
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const on = () => setProgress(el.scrollHeight > el.clientHeight ? el.scrollTop / (el.scrollHeight - el.clientHeight) : 0);
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, []);

  const step = useCallback((d: number) => setZoom((z) => Math.min(3, Math.max(0.5, Math.round((z + d) * 10) / 10))), []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  }, []);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  // ---- pintasan keyboard ----
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT" || !doc) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); goTo(Math.min(doc.numPages, page + 1)); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); goTo(Math.max(1, page - 1)); }
      else if (e.key === "+" || e.key === "=") step(0.2);
      else if (e.key === "-") step(-0.2);
      else if (e.key.toLowerCase() === "f") toggleFull();
      else if (e.key === "Home") goTo(1);
      else if (e.key === "End") goTo(doc.numPages);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [doc, page, goTo, step, toggleFull]);

  const fit = Math.max(200, Math.min(boxW - 24, 920));
  const width = Math.round(fit * zoom);
  const total = doc?.numPages ?? 0;

  return (
    <div className="reader" ref={root}>
      <header className="reader-bar">
        <Link className="btn icon ghost" href={backHref} aria-label="Kembali ke detail publikasi" title="Kembali">
          <Icon name="back" />
        </Link>
        <h1 title={title}>{title}</h1>
        <div className="pdf-tools" role="toolbar" aria-label="Kontrol pembaca">
          <button type="button" className="btn icon sm ghost" onClick={() => goTo(Math.max(1, page - 1))} disabled={!doc || page <= 1} aria-label="Halaman sebelumnya">
            <Icon name="left" />
          </button>
          <form
            className="pdf-pg"
            onSubmit={(e) => {
              e.preventDefault();
              const n = parseInt(pageInput, 10);
              if (doc && n >= 1 && n <= total) goTo(n);
              else setPageInput(String(page));
            }}
          >
            <input className="input" value={pageInput} onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))} inputMode="numeric" aria-label="Nomor halaman" disabled={!doc} />
            <span>/ {total || "–"}</span>
          </form>
          <button type="button" className="btn icon sm ghost" onClick={() => goTo(Math.min(total, page + 1))} disabled={!doc || page >= total} aria-label="Halaman berikutnya">
            <Icon name="right" />
          </button>
          <span className="sep hide-m" />
          <button type="button" className="btn icon sm ghost hide-m" onClick={() => step(-0.2)} disabled={zoom <= 0.5} aria-label="Perkecil">
            <Icon name="minus" />
          </button>
          <button type="button" className="pdf-zoom hide-m btn sm ghost" onClick={() => setZoom(1)} title="Sesuaikan lebar" aria-label={`Zoom ${Math.round(zoom * 100)}%, klik untuk sesuaikan lebar`}>
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" className="btn icon sm ghost hide-m" onClick={() => step(0.2)} disabled={zoom >= 3} aria-label="Perbesar">
            <Icon name="plus" />
          </button>
          <button type="button" className="btn icon sm ghost hide-m" onClick={toggleFull} aria-label={full ? "Keluar layar penuh" : "Layar penuh"} title="Layar penuh (F)">
            <Icon name={full ? "shrink" : "expand"} />
          </button>
          <a className="btn sm solid" href={downloadHref} aria-label="Unduh PDF">
            <Icon name="down" /> <span className="hide-m">Unduh</span>
          </a>
        </div>
      </header>
      <div className="pdf-progress" aria-hidden="true"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>

      {resume && (
        <div className="resume-bar" role="status">
          <Icon name="clock" /> Lanjutkan dari halaman {resume}?
          <button type="button" className="btn sm solid" onClick={() => { goTo(resume); setResume(null); }}>Lanjutkan</button>
          <button type="button" className="btn sm ghost" onClick={() => setResume(null)}>Dari awal</button>
        </div>
      )}

      <div className="pdf-scroll" ref={scroller} tabIndex={0} aria-label={`Isi publikasi ${title}`}>
        {phase.name === "loading" && (
          <div className="pdf-state" role="status">
            <div className="ring" aria-hidden="true" />
            <h2>Menyiapkan publikasi…</h2>
            <p>{phase.pct > 0 ? `Mengunduh ${phase.pct}%` : "Menghubungi penyimpanan berkas"}</p>
            <div className="bar" aria-hidden="true"><i style={{ width: `${phase.pct}%` }} /></div>
          </div>
        )}
        {phase.name === "error" && (
          <div className="pdf-state" role="alert">
            <h2>{phase.title}</h2>
            <p>{phase.detail}</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
              <button type="button" className="btn solid" onClick={() => setAttempt((a) => a + 1)}>
                <Icon name="refresh" /> Coba lagi
              </button>
              <a className="btn" href={downloadHref}><Icon name="down" /> Unduh PDF</a>
            </div>
          </div>
        )}
        {doc && boxW > 0 && Array.from({ length: doc.numPages }, (_, i) => <PageSlot key={`${i}-${width}`} doc={doc} num={i + 1} width={width} ratio0={ratio} />)}
      </div>
    </div>
  );
}

function PageSlot({ doc, num, width, ratio0 }: { doc: PDFDocumentProxy; num: number; width: number; ratio0: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(ratio0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let alive = true;
    let drawn = false;
    let job: RenderTask | undefined;

    const draw = async () => {
      if (drawn) return;
      drawn = true;
      const p = await doc.getPage(num);
      if (!alive) return;
      const base = p.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = p.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      if (!c) return;
      c.width = vp.width;
      c.height = vp.height;
      c.style.width = `${width}px`;
      c.style.height = `${vp.height / dpr}px`;
      setRatio(base.height / base.width);
      job = p.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp });
      try {
        await job.promise;
      } catch {
        /* dibatalkan saat digulir menjauh */
      }
    };
    const clear = () => {
      drawn = false;
      job?.cancel();
      const c = canvas.current;
      if (c) {
        c.width = 0;
        c.height = 0;
      }
    };

    const io = new IntersectionObserver(([en]) => (en.isIntersecting ? void draw() : clear()), { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
      clear();
    };
  }, [doc, num, width]);

  return (
    <div ref={box} data-page={num} className="pdf-page" style={{ width, height: Math.round(width * ratio) }}>
      <canvas ref={canvas} aria-label={`Halaman ${num}`} />
      <span className="pn" aria-hidden="true">{num}</span>
    </div>
  );
}
