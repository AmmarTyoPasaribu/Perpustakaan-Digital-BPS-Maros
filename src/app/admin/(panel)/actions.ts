"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { requireAdmin, supabaseService } from "@/lib/admin";
import { deleteObject, signedPut } from "@/lib/b2";
import { slugify } from "@/lib/format";

const MAX_PDF = 100 * 1024 * 1024;
const MAX_COVER = 4 * 1024 * 1024; // batas body Server Action di hosting serverless ±4,5 MB
const PDF_KEY = /^pdf\/[0-9a-f-]{36}\.pdf$/;

export type SaveState = { error?: string } | undefined;

/** Langkah 1 unggah PDF: minta URL tujuan langsung ke Backblaze (berkas tidak lewat server kita). */
export async function presignPdf(size: number, type: string): Promise<{ key: string; url: string } | { error: string }> {
  await requireAdmin();
  if (type !== "application/pdf") return { error: "Berkas harus PDF." };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_PDF) return { error: "Ukuran PDF maksimal 100 MB." };
  const key = `pdf/${crypto.randomUUID()}.pdf`;
  return { key, url: await signedPut(key, "application/pdf") };
}

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => text(f, k) || null;

async function storeCover(file: File, base: string) {
  const buf = Buffer.from(await file.arrayBuffer());
  const svc = supabaseService();
  for (const [size, w] of [["thumb", 480], ["medium", 720]] as const) {
    const out = await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    const { error } = await svc.storage.from("covers").upload(`${size}/${base}.webp`, out, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });
    if (error) throw new Error(error.message);
  }
}

async function removeCover(key: string | null) {
  if (!key) return;
  await supabaseService().storage.from("covers").remove([`thumb/${key}.webp`, `medium/${key}.webp`]);
}

export async function savePublication(_prev: SaveState, form: FormData): Promise<SaveState> {
  const { db } = await requireAdmin();

  const id = opt(form, "id");
  const title = text(form, "title");
  if (!title || title.length > 300) return { error: "Judul wajib diisi (maksimal 300 karakter)." };

  const yearRaw = text(form, "year");
  const year = yearRaw ? parseInt(yearRaw, 10) : null;
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2100)) return { error: "Tahun tidak valid." };

  const release = opt(form, "release_date");
  if (release && !/^\d{4}-\d{2}-\d{2}$/.test(release)) return { error: "Tanggal rilis tidak valid." };

  const typeRaw = text(form, "type_id");
  const newPdf = opt(form, "pdf_key");
  const oldPdf = opt(form, "old_pdf_key");
  if (newPdf && !PDF_KEY.test(newPdf)) return { error: "Kunci berkas PDF tidak valid." };
  const pdfKey = newPdf ?? oldPdf;
  const sizeRaw = parseInt(text(form, "pdf_size_bytes"), 10);

  const cover = form.get("cover");
  const hasCover = cover instanceof File && cover.size > 0;
  if (hasCover) {
    if (!cover.type.startsWith("image/")) return { error: "Cover harus berupa gambar (JPG/PNG/WebP)." };
    if (cover.size > MAX_COVER) return { error: "Ukuran cover maksimal 4 MB." };
  }

  const pubId = id ?? crypto.randomUUID();
  const oldCover = opt(form, "old_cover_key");
  let coverKey = oldCover;
  if (hasCover) {
    coverKey = `${pubId}-${Date.now().toString(36)}`;
    try {
      await storeCover(cover, coverKey);
    } catch (e) {
      return { error: `Gagal menyimpan cover: ${(e as Error).message}` };
    }
  }

  const fields = {
    title,
    abstract: opt(form, "abstract"),
    year,
    release_date: release,
    region: text(form, "region") || "Kabupaten Maros",
    type_id: typeRaw ? parseInt(typeRaw, 10) : null,
    issn: opt(form, "issn"),
    catalog_number: opt(form, "catalog_number"),
    pdf_key: pdfKey,
    // form mengirim ukuran berkas baru, atau ukuran berkas lama bila PDF tidak diganti
    pdf_size_bytes: pdfKey && Number.isFinite(sizeRaw) ? sizeRaw : null,
    cover_key: coverKey,
  };

  if (id) {
    const { error } = await db.from("publications").update(fields).eq("id", id);
    if (error) return { error: `Gagal menyimpan: ${error.message}` };
  } else {
    const base = slugify(title) || "publikasi";
    let { error } = await db.from("publications").insert({ id: pubId, slug: base, ...fields });
    if (error?.code === "23505") ({ error } = await db.from("publications").insert({ id: pubId, slug: `${base}-${pubId.slice(0, 6)}`, ...fields }));
    if (error) return { error: `Gagal menyimpan: ${error.message}` };
  }

  // Bersihkan berkas lama yang sudah diganti (setelah database berhasil diperbarui)
  if (newPdf && oldPdf && newPdf !== oldPdf) await deleteObject(oldPdf).catch(() => {});
  if (hasCover && oldCover) await removeCover(oldCover).catch(() => {});

  revalidatePath("/", "layout");
  redirect("/admin?ok=tersimpan");
}

export async function deletePublication(form: FormData) {
  const { db } = await requireAdmin();
  const id = text(form, "id");
  if (!id) return;
  const { data: p } = await db.from("publications").select("id,bps_pub_id,title,pdf_key,cover_key").eq("id", id).maybeSingle();
  if (!p) redirect("/admin");

  // Catat agar tidak muncul lagi sebagai "baru" saat sinkronisasi dari BPS
  if (p.bps_pub_id) await db.from("deleted_publications").upsert({ bps_pub_id: p.bps_pub_id, title: p.title });
  const { error } = await db.from("publications").delete().eq("id", id);
  if (error) redirect(`/admin?err=${encodeURIComponent(error.message)}`);

  if (p.pdf_key) await deleteObject(p.pdf_key).catch(() => {});
  await removeCover(p.cover_key).catch(() => {});

  revalidatePath("/", "layout");
  redirect("/admin?ok=dihapus");
}
