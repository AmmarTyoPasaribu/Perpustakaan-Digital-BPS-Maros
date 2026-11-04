import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Perpustakaan Digital BPS Kabupaten Maros",
    short_name: "Perpus BPS Maros",
    description: "Baca dan unduh publikasi statistik BPS Kabupaten Maros.",
    start_url: "/?src=app",
    display: "standalone",
    background_color: "#f7f2e8",
    theme_color: "#0a69aa",
    lang: "id",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
