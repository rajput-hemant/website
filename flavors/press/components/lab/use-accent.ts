"use client";

import { createAccentHook } from "@/lib/lab/accent";

/**
 * The experiments' inks, live: the P2 blue plate for the particles (pink
 * alone is too pale on the sheet to read as a word) with P1 pink flecked
 * through it, the two plates the edition prints everything in.
 */
export const useAccent = createAccentHook({
  server: {
    hue: 345,
    accent: "rgb(50, 85, 164)",
    foreground: "rgb(255, 72, 176)",
    theme: "light",
  },
  accent: () => "var(--color-blue)",
  foreground: "var(--color-pink, CanvasText)",
  defaultHue: 345,
});
