import { notFound } from "next/navigation";
import { PubForm, type FormPub } from "../../PubForm";
import { requireAdmin } from "@/lib/admin";
import { coverUrl } from "@/lib/format";
import { getFacets } from "@/lib/queries";

export const metadata = { title: "Edit publikasi" };

export default async function EditPub({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireAdmin();
  const [{ data: p }, { data: types }, facets] = await Promise.all([
    db.from("publications").select("id,title,abstract,year,release_date,region,type_id,issn,catalog_number,pdf_key,pdf_size_bytes,cover_key").eq("id", id).maybeSingle(),
    db.from("publication_types").select("id,name").order("sort_order"),
    getFacets(),
  ]);
  if (!p) notFound();
  const pub: FormPub = { ...p, coverPreview: coverUrl(p.cover_key, "thumb") };
  return (
    <>
      <h1>Edit publikasi</h1>
      <PubForm pub={pub} types={types ?? []} regions={facets.regions.map((r) => r.name)} />
    </>
  );
}
