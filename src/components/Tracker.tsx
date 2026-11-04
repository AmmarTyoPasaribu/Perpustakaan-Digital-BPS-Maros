"use client";
import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

function source(): "qr" | "kiosk" | "web" {
  try {
    const fromUrl = new URLSearchParams(location.search).get("src");
    if (fromUrl === "qr" || fromUrl === "kiosk") sessionStorage.setItem("src", fromUrl);
    const s = sessionStorage.getItem("src");
    return s === "qr" || s === "kiosk" ? s : "web";
  } catch {
    return "web";
  }
}

/** Mencatat kunjungan (sekali per sesi) atau pembacaan sebuah publikasi (anonim). */
export function Tracker({ event, id }: { event: "visit" | "read"; id?: string }) {
  useEffect(() => {
    try {
      if (event === "visit") {
        if (sessionStorage.getItem("visited")) return;
        sessionStorage.setItem("visited", "1");
      }
    } catch {
      /* sessionStorage tidak tersedia: tetap catat */
    }
    void supabaseBrowser().rpc("track_event", { p_publication: id ?? null, p_event: event, p_source: source() });
  }, [event, id]);
  return null;
}
