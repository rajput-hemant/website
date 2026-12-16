"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** The viridian accent and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 168,
    accent: "rgb(14, 107, 88)",
    foreground: "rgb(18, 18, 18)",
    theme: "light",
  },
  accent: () => "var(--color-accent)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 168,
});
