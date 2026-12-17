"use client";

import { createAccentHook } from "@/lib/lab/accent";

/**
 * The bezel's rhodium and the page's ink, live, for this edition's WebGL
 * experiments. The stage is the dark well in both themes, so the accent is
 * the light rhodium band, never the blued steel that vanishes on it.
 */
export const useAccent = createAccentHook({
  server: {
    hue: 32,
    accent: "rgb(255, 178, 107)",
    foreground: "rgb(243, 214, 194)",
    theme: "dark",
  },
  accent: () => "var(--color-lab-accent)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 32,
});
