import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Klien publik tanpa sesi: untuk membaca katalog (dibatasi RLS: hanya baca). */
export function supabasePublic() {
  return createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Klien berbasis cookie sesi: untuk area admin (RLS memeriksa is_admin()). */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(URL_, KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* dipanggil dari Server Component: sesi di-refresh oleh proxy.ts */
        }
      },
    },
  });
}
