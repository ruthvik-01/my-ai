"use client";

import { useEffect, useCallback } from "react";
import { useSettingsStore } from "@/store/settings-store";
import type { Theme } from "@/types/settings";

export function useTheme() {
  const { theme, setTheme } = useSettingsStore();

  const applyTheme = useCallback((newTheme: Theme) => {
    const root = document.documentElement;
    const systemDark =
      newTheme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = newTheme === "dark" || systemDark;

    if (isDark) {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (theme === "system") {
        applyTheme("system");
      }
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [theme, applyTheme]);

  const toggleTheme = useCallback(() => {
    const themes: Theme[] = ["light", "dark", "system"];
    const currentIndex = themes.indexOf(theme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    setTheme(nextTheme);
  }, [theme, setTheme]);

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  return {
    theme,
    setTheme,
    toggleTheme,
    isDark,
  };
}
