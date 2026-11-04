import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server Action hanya untuk form kecil; berkas PDF diunggah langsung ke Backblaze lewat URL bertanda tangan.
  poweredByHeader: false,
};

export default nextConfig;
