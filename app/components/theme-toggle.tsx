"use client";

import { Switch } from "@kejar-pixels/react";
import { useEffect, useState } from "react";
import { THEME_KEY } from "./theme";

export function ThemeToggle() {
  // null until mounted: the server doesn't know the theme, and THEME_SCRIPT has already applied it.
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-theme") === "dark");
  }, []);

  function change(next: boolean) {
    setDark(next);
    if (next) document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    try {
      localStorage.setItem(THEME_KEY, next ? "gelap" : "terang");
    } catch {
      // Storage blocked (private window): the switch still works for this page.
    }
  }

  return (
    <Switch
      label="Tema gelap"
      checked={dark ?? false}
      disabled={dark === null}
      onChange={(event) => change(event.currentTarget.checked)}
    />
  );
}
