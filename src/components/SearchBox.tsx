"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { coverUrl } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase-browser";

type Hit = { id: string; slug: string; title: string; year: number | null; region: string; cover_key: string | null };

const clean = (s: string) => s.replace(/[,()*%\\"']/g, " ").replace(/\s+/g, " ").trim();

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </>
  );
}

/** Kotak cari dengan saran langsung (judul + sampul), navigasi keyboard, dan pintasan "/". */
export function SearchBox({ variant = "top" }: { variant?: "top" | "hero" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const listId = useId();
  const inputId = variant === "top" ? "q" : "q-hero";
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(variant === "top" ? (sp.get("q") ?? "") : "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);

  // Ikuti kata kunci di URL (mis. setelah menekan chip "hapus")
  useEffect(() => {
    if (variant === "top") setQ(sp.get("q") ?? "");
  }, [sp, variant]);

  // Ambil saran (ditunda 180 ms supaya tidak memanggil server setiap ketukan)
  useEffect(() => {
    const term = clean(q);
    if (term.length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      const like = `%${term}%`;
      const { data } = await supabaseBrowser()
        .from("publications")
        .select("id,slug,title,year,region,cover_key")
        .or(`title.ilike.${like},region.ilike.${like}`)
        .order("year", { ascending: false, nullsFirst: false })
        .limit(6);
      setHits((data as Hit[]) ?? []);
      setLoading(false);
      setActive(-1);
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  // Tutup saat klik di luar
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Pintasan "/" untuk langsung mencari (kotak di navbar saja)
  useEffect(() => {
    if (variant !== "top") return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant]);

  function submit(term = q) {
    const t = term.trim();
    setOpen(false);
    input.current?.blur();
    router.push(t ? `/?q=${encodeURIComponent(t)}` : "/");
  }

  const term = clean(q);
  const showList = open && term.length >= 2;
  const total = hits.length + 1; // +1 = "lihat semua hasil"

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % total);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? total - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (e.key === "Enter" && showList && active >= 0 && active < hits.length) {
      e.preventDefault();
      setOpen(false);
      router.push(`/publikasi/${hits[active].slug}`);
    }
  }

  return (
    <div className={`searchbox${variant === "hero" ? " big" : ""}`} ref={wrap}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Icon name="search" />
        <input
          ref={input}
          id={inputId}
          name="q"
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={variant === "hero" ? "Cari judul, kecamatan, atau tahun… mis. “Bantimurung 2024”" : "Cari publikasi…"}
          aria-label="Cari publikasi"
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          enterKeyHint="search"
        />
        {variant === "top" && !q && <kbd aria-hidden="true">/</kbd>}
        <button type="submit" className="go">Cari</button>
      </form>

      {showList && (
        <div className="suggest" id={listId} role="listbox" aria-label="Saran publikasi">
          {loading && hits.length === 0 && <div className="empty-s">Mencari…</div>}
          {!loading && hits.length === 0 && <div className="empty-s">Tidak ada judul yang cocok. Tekan Enter untuk mencari di abstrak.</div>}
          {hits.map((h, i) => {
            const c = coverUrl(h.cover_key, "thumb");
            return (
              <Link
                key={h.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                href={`/publikasi/${h.slug}`}
                onClick={() => setOpen(false)}
                onMouseEnter={() => setActive(i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c ? <img src={c} alt="" /> : <span style={{ width: 34 }} />}
                <span>
                  <span className="t"><Highlight text={h.title} term={term} /></span>
                  <span className="s">{[h.year, h.region].filter(Boolean).join(" · ")}</span>
                </span>
              </Link>
            );
          })}
          <button type="button" id={`${listId}-${hits.length}`} role="option" aria-selected={active === hits.length} className="all" onClick={() => submit()}>
            Lihat semua hasil untuk “{q.trim()}” <Icon name="arrowRight" />
          </button>
        </div>
      )}
    </div>
  );
}
