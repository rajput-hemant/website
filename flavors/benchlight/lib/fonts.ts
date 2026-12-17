import { Archivo, IBM_Plex_Mono } from "next/font/google";

/*
 * The shop's face: Archivo, a grotesque with the plain, slightly stubborn
 * shapes of sign-trade lettering, its width axis letting labels run
 * condensed like stencilled manifold tags and names run full.
 */
const sans = Archivo({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
  variable: "--font-shop",
});

/* The work order's figures: bores, lengths and counts, in a plain mono. */
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
  variable: "--font-order",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [sans.variable, mono.variable].join(" ");
