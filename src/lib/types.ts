export type TypeRef = { name: string; slug: string };

export type Pub = {
  id: string;
  bps_pub_id: string | null;
  title: string;
  slug: string;
  abstract: string | null;
  issn: string | null;
  catalog_number: string | null;
  release_date: string | null;
  year: number | null;
  region: string;
  type_id: number | null;
  pdf_key: string | null;
  cover_key: string | null;
  pdf_size_bytes: number | null;
  bps_updt_date: string | null;
  bps_has_update: boolean;
  view_count: number;
  download_count: number;
  created_at: string;
  updated_at: string;
  publication_types: TypeRef | null;
};

// Kolom yang dipilih (tanpa kolom `search` tsvector)
export const PUB_COLS =
  "id,bps_pub_id,title,slug,abstract,issn,catalog_number,release_date,year,region,type_id,pdf_key,cover_key,pdf_size_bytes,bps_updt_date,bps_has_update,view_count,download_count,created_at,updated_at";

export type Facets = {
  types: { id: number; slug: string; name: string; count: number }[];
  years: { year: number; count: number }[];
  regions: { name: string; count: number }[];
  total: number;
};
