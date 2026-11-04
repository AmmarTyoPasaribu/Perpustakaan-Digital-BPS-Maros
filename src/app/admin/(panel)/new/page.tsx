import { PubForm } from "../PubForm";
import { requireAdmin } from "@/lib/admin";
import { getFacets } from "@/lib/queries";

export const metadata = { title: "Tambah publikasi" };

export default async function NewPub() {
  const { db } = await requireAdmin();
  const [{ data: types }, facets] = await Promise.all([db.from("publication_types").select("id,name").order("sort_order"), getFacets()]);
  return (
    <>
      <h1>Tambah publikasi</h1>
      <PubForm types={types ?? []} regions={facets.regions.map((r) => r.name)} />
    </>
  );
}
