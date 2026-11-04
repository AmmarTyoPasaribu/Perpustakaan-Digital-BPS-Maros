export const SORTS = {
  terbaru: "Terbaru",
  terlama: "Terlama",
  "judul-az": "Judul A–Z",
  "judul-za": "Judul Z–A",
  "tahun-baru": "Tahun (terbaru)",
  "tahun-lama": "Tahun (terlama)",
  populer: "Terpopuler",
} as const;
export type SortKey = keyof typeof SORTS;
