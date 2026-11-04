"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let c: SupabaseClient | undefined;

/** Klien browser dengan publishable key (hanya bisa baca katalog & memanggil track_event). */
export function supabaseBrowser() {
  return (c ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}
