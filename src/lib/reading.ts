/* Riwayat baca disimpan di perangkat pengunjung (localStorage), tanpa akun dan tanpa dikirim ke server. */
export type Recent = { slug: string; title: string; cover_key: string | null; hue: number; page: number; total: number; t: number };

const KEY = "pd:recent";
const MAX = 12;

export function getRecent(): Recent[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function getProgress(slug: string): Recent | undefined {
  return getRecent().find((r) => r.slug === slug);
}

export function saveProgress(r: Omit<Recent, "t">) {
  try {
    const list = getRecent().filter((x) => x.slug !== r.slug);
    list.unshift({ ...r, t: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* penyimpanan tidak tersedia: abaikan */
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
