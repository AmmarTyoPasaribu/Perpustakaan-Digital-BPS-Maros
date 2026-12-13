"use client";
/* Dipakai bila data tidak bisa dimuat (mis. database sedang tidak aktif): tampil pesan ramah, bukan error 500 mentah. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center", fontFamily: "var(--ui)" }}>
      <div style={{ maxWidth: 460 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-bps.svg" alt="Logo BPS" width={72} height={56} style={{ margin: "0 auto 16px" }} />
        <h1 style={{ fontFamily: "var(--display)", fontWeight: 500, fontSize: "1.8rem", margin: "0 0 8px" }}>Perpustakaan sedang istirahat sebentar</h1>
        <p style={{ color: "var(--mute)", marginBottom: 20 }}>
          Data publikasi belum bisa dimuat saat ini. Ini bukan kesalahanmu. Coba muat ulang beberapa saat lagi, atau minta bantuan petugas
          di kantor BPS Kabupaten Maros.
        </p>
        <button type="button" className="btn solid lg" onClick={() => retry()}>
          Coba lagi
        </button>
        {error.digest && <p style={{ marginTop: 18, fontSize: ".75rem", color: "var(--mute)" }}>Kode galat: {error.digest}</p>}
      </div>
    </div>
  );
}
