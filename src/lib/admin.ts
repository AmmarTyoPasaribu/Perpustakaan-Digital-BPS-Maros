import "server-only";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase";

/** Pastikan pemanggil login DAN terdaftar di tabel `admins`. Dipakai di setiap halaman & aksi admin. */
export async function requireAdmin() {
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!data) redirect("/admin/login?e=bukan-admin");
  return { db, user };
}

/** Klien dengan secret key (melewati RLS). HANYA untuk server, dan hanya setelah requireAdmin(). */
export function supabaseService() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
