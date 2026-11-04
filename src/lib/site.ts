import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";

/** Alamat dasar situs: NEXT_PUBLIC_SITE_URL bila diisi, jika tidak dari header permintaan. */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** QR code sebagai string SVG (tanpa permintaan jaringan). */
export async function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1c2230", light: "#ffffff" } });
}
