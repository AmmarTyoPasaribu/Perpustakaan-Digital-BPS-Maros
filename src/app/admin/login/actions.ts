"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

// `email` dikembalikan supaya kolom email tidak kosong setelah salah password
export type LoginState = { error?: string; email?: string } | undefined;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan password.", email };

  const db = await supabaseServer();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email atau password salah.", email };

  const { data: admin } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await db.auth.signOut();
    return { error: "Akun ini bukan admin perpustakaan.", email };
  }
  redirect("/admin");
}

export async function logout() {
  const db = await supabaseServer();
  await db.auth.signOut();
  redirect("/admin/login");
}
