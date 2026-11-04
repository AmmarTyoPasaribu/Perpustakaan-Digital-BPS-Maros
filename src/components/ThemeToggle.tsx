"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);

  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* diabaikan */
    }
    setDark(!dark);
  }

  return (
    <button type="button" className="iconbtn" onClick={toggle} aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
