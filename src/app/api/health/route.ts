import { NextResponse } from "next/server";
import { supabasePublic } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * Titik cek kesehatan. Dipanggil terjadwal oleh Vercel Cron (vercel.json) agar proyek Supabase gratis
 * tidak dijeda karena tidak ada aktivitas selama 7 hari. Hanya membaca 1 baris, tanpa data sensitif.
 */
export async function GET() {
  const t0 = Date.now();
  try {
    const { error, count } = await supabasePublic().from("publications").select("id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, publications: count, ms: Date.now() - t0 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message, ms: Date.now() - t0 }, { status: 503 });
  }
}
