import { notFound } from "next/navigation";
import { PdfReader } from "@/components/PdfReader";
import { Tracker } from "@/components/Tracker";
import { signedGet } from "@/lib/b2";
import { hueOf } from "@/lib/format";
import { getBySlug } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ hal?: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await getBySlug((await params).slug);
  return { title: p ? `Baca: ${p.title}` : "Publikasi tidak ditemukan" };
}

export default async function Baca({ params, searchParams }: Props) {
  const [{ slug }, { hal }] = await Promise.all([params, searchParams]);
  const pub = await getBySlug(slug);
  if (!pub || !pub.pdf_key) notFound();
  const src = await signedGet(pub.pdf_key);
  const start = parseInt(hal ?? "", 10);

  return (
    <>
      <PdfReader
        url={src}
        slug={pub.slug}
        title={pub.title}
        coverKey={pub.cover_key}
        hue={hueOf(pub.publication_types?.slug)}
        backHref={`/publikasi/${pub.slug}`}
        downloadHref={`/api/download/${pub.id}`}
        initialPage={Number.isFinite(start) ? start : undefined}
      />
      <Tracker event="read" id={pub.id} />
    </>
  );
}
