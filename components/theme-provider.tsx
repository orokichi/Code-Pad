"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { ACCENTS } from "@/lib/settings";

/** Keeps <html> classes and CSS custom properties in sync with settings. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useStore((s) => s.settings.theme);
  const accent = useStore((s) => s.settings.accent);
  const density = useStore((s) => s.settings.density);
  const showGridDots = useStore((s) => s.settings.showGridDots);
  const uiFontScale = useStore((s) => s.settings.uiFontScale);
  const reduceMotion = useStore((s) => s.settings.reduceMotion);
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isDark = theme === "dark" || (theme === "auto" && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.dataset.theme = isDark ? "dark" : "light";
    root.style.colorScheme = isDark ? "dark" : "light";

    const pair = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0];
    const accentValue = isDark ? pair.dark : pair.light;
    root.style.setProperty("--accent", accentValue);
    root.style.setProperty("--accent-soft", isDark ? colorMixDark(pair.dark) : colorMixLight(pair.light));
    root.style.setProperty("--accent-fg", isDark ? "#04130d" : "#ffffff");
    root.dataset.density = density;
    root.dataset.grid = showGridDots ? "on" : "off";
    root.dataset.reduceMotion = reduceMotion ? "on" : "off";
    root.style.fontSize = `${clamp(uiFontScale, 85, 120)}%`;
  }, [isDark, accent, density, showGridDots, reduceMotion, uiFontScale]);

  return <>{children}</>;
}

function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n));
}

/** Rough tinted background for the accent chip; computed without extra deps. */
function colorMixDark(hex: string) {
  return mix(hex, "#121211", 0.86);
}
function colorMixLight(hex: string) {
  return mix(hex, "#ffffff", 0.9);
}
function mix(a: string, b: string, t: number) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const c = pa.map((v, i) => Math.round(v * (1 - t) + pb[i] * t));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}
