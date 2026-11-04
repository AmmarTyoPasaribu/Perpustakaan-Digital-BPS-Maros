/* Kerangka tampilan sementara saat halaman berpindah, supaya tidak terasa "diam". */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <div className="sk" style={{ height: 34, width: 260, marginBottom: 18 }} />
      <div className="sk" style={{ height: 58, borderRadius: 16, marginBottom: 20 }} />
      <div className="cards">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card" style={{ animation: "none", padding: 14, gap: 12 }}>
            <div className="sk" style={{ aspectRatio: "3/4", borderRadius: 10 }} />
            <div className="sk" style={{ height: 12, width: "50%" }} />
            <div className="sk" style={{ height: 18 }} />
            <div className="sk" style={{ height: 18, width: "70%" }} />
            <div className="sk" style={{ height: 38, borderRadius: 999 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
