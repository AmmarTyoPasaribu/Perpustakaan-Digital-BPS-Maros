import Link from "next/link";
import { logout } from "../login/actions";
import { AdminNav } from "./AdminNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: { default: "Admin", template: "%s · Admin Perpustakaan" } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <>
      <header className="admin-bar">
        <Link href="/admin" className="ab">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-bps.svg" alt="" width={34} height={26} />
          Admin Perpustakaan
        </Link>
        <AdminNav />
        <span className="mute" style={{ fontSize: ".82rem" }}>{user.email}</span>
        <ThemeToggle />
        <Link className="btn sm plain" href="/" target="_blank">
          Lihat situs
        </Link>
        <form action={logout}>
          <button className="btn sm danger">Keluar</button>
        </form>
      </header>
      <div className="admin-wrap">{children}</div>
    </>
  );
}
