import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Masuk Admin" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <div className="login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lg" src="/brand/logo-bps.svg" alt="Logo BPS" width={72} height={56} />
      <h1>Masuk Admin</h1>
      <p className="mute" style={{ marginBottom: 20 }}>Kelola koleksi Perpustakaan Digital BPS Kabupaten Maros.</p>
      {e === "bukan-admin" && <div className="msg err">Akun yang sedang masuk bukan admin. Masuk dengan akun admin.</div>}
      <LoginForm />
      <p style={{ marginTop: 18, fontSize: ".9rem" }}>
        <Link href="/" style={{ textDecoration: "underline", color: "var(--mute)" }}>← Kembali ke perpustakaan</Link>
      </p>
    </div>
  );
}
