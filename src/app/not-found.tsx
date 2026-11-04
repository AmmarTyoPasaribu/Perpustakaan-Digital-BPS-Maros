import Link from "next/link";
import { EmptyArt } from "@/components/PubCard";

export default function NotFound() {
  return (
    <div className="empty" style={{ minHeight: "80vh", display: "grid", placeContent: "center" }}>
      <EmptyArt />
      <h2>Halaman tidak ditemukan</h2>
      <p>Publikasi atau halaman yang kamu cari tidak ada, atau sudah dipindahkan.</p>
      <p>
        <Link className="btn solid" href="/">Kembali ke beranda</Link>
      </p>
    </div>
  );
}
