"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { SORTS, type SortKey } from "@/lib/sorts";

export function SortSelect({ value }: { value: SortKey }) {
  const router = useRouter();
  const sp = useSearchParams();
  return (
    <label className="sort">
      <span>Urutkan</span>
      <select
        value={value}
        aria-label="Urutkan publikasi"
        onChange={(e) => {
          const p = new URLSearchParams(sp.toString());
          if (e.target.value === "terbaru") p.delete("sort");
          else p.set("sort", e.target.value);
          p.delete("page");
          if (!p.toString()) p.set("semua", "1");
          router.push(`/?${p}`, { scroll: false });
        }}
      >
        {Object.entries(SORTS).map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
