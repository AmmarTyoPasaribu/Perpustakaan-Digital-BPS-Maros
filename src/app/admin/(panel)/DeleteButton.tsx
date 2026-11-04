"use client";
import { deletePublication } from "./actions";

export function DeleteButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deletePublication}
      onSubmit={(e) => {
        if (!confirm(`Hapus publikasi ini?\n\n${title}\n\nBerkas PDF dan cover ikut dihapus. Tindakan ini tidak bisa dibatalkan.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn danger">Hapus</button>
    </form>
  );
}
