"use client";
/* Komponen interaktif kecil yang dipakai di banyak halaman. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

/** Tampilkan pesan singkat di bawah layar. */
export function toast(msg: string) {
  window.dispatchEvent(new CustomEvent("toast", { detail: msg }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, msg: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2600);
    };
    window.addEventListener("toast", on);
    return () => window.removeEventListener("toast", on);
  }, []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((i) => (
        <div key={i.id} className="toast">{i.msg}</div>
      ))}
    </div>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button type="button" className="totop" data-show={show} aria-label="Kembali ke atas" tabIndex={show ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
      <Icon name="arrowUp" />
    </button>
  );
}

/** Angka yang "menghitung naik" saat terlihat. Tanpa JS / gerak dikurangi: langsung angka akhir. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLElement>(null);
  const [n, setN] = useState(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    setN(0);
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1100);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [value]);
  return <b ref={ref}>{n.toLocaleString("id-ID")}</b>;
}

/** Rak horizontal dengan tombol geser kiri/kanan. */
export function Shelf({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: true, r: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const on = () => setEdge({ l: el.scrollLeft < 8, r: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    on();
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      el.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  const by = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <div className="shelf">
      <button type="button" className="shelf-nav l" hidden={edge.l} onClick={() => by(-1)} aria-label={`Geser ${label} ke kiri`}>
        <Icon name="left" />
      </button>
      <div className="shelf-track" ref={track} role="list" aria-label={label}>
        {children}
      </div>
      <button type="button" className="shelf-nav r" hidden={edge.r} onClick={() => by(1)} aria-label={`Geser ${label} ke kanan`}>
        <Icon name="right" />
      </button>
    </div>
  );
}

/** Tombol tampilan kisi/daftar untuk katalog (pilihan diingat di perangkat ini). */
export function ViewToggle({ target }: { target: string }) {
  const [view, setView] = useState<"grid" | "list">("grid");
  useEffect(() => {
    let v: "grid" | "list" = "grid";
    try {
      if (localStorage.getItem("view") === "list") v = "list";
    } catch {}
    setView(v);
  }, []);
  useEffect(() => {
    document.getElementById(target)?.setAttribute("data-view", view);
  }, [view, target]);
  const set = (v: "grid" | "list") => {
    setView(v);
    try {
      localStorage.setItem("view", v);
    } catch {}
  };
  return (
    <div className="seg" role="group" aria-label="Tampilan">
      <button type="button" aria-pressed={view === "grid"} onClick={() => set("grid")} aria-label="Tampilan kisi" title="Kisi">
        <Icon name="grid" size={16} />
      </button>
      <button type="button" aria-pressed={view === "list"} onClick={() => set("list")} aria-label="Tampilan daftar" title="Daftar">
        <Icon name="list" size={16} />
      </button>
    </div>
  );
}

export function ShareButton({ title, path }: { title: string; path: string }) {
  async function share() {
    const url = new URL(path, location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Tautan disalin");
    } catch {
      /* dibatalkan pengguna */
    }
  }
  return (
    <button type="button" className="btn lg plain" onClick={share}>
      <Icon name="share" /> Bagikan
    </button>
  );
}

export function Abstract({ text: raw }: { text: string }) {
  // Abstrak dari BPS kadang berisi tag HTML mentah (mis. "<br>"): ubah jadi paragraf, buang tag lain
  const text = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  const long = text.length > 700;
  const [open, setOpen] = useState(!long);
  const paras = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      <div className={`abs${open ? "" : " clamp"}`}>
        {paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {long && (
        <button type="button" className="linkbtn" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Tampilkan lebih sedikit" : "Baca selengkapnya"}
        </button>
      )}
    </>
  );
}
