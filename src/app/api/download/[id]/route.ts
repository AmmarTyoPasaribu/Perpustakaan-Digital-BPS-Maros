import { NextResponse } from "next/server";
import { signedGet } from "@/lib/b2";
import { supabasePublic } from "@/lib/supabase";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Tidak ditemukan", { status: 404 });

  const db = supabasePublic();
  const { data } = await db.from("publications").select("id,slug,pdf_key").eq("id", id).maybeSingle();
  if (!data?.pdf_key) return new NextResponse("Berkas belum tersedia", { status: 404 });

  const src = new URL(req.url).searchParams.get("src");
  await db.rpc("track_event", { p_publication: data.id, p_event: "download", p_source: src === "qr" || src === "kiosk" ? src : "web" });

  const url = await signedGet(data.pdf_key, { download: `${data.slug}.pdf` });
  return NextResponse.redirect(url, 302);
}
