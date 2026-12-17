import { EB_Garamond, IBM_Plex_Sans_Condensed } from "next/font/google";

/* The register's face: an old-style roman, for names, titles and reading. */
const serif = EB_Garamond({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-book",
});

/* The observer's hand for labels, scales and numbers: a narrow, plain sans. */
const sans = IBM_Plex_Sans_Condensed({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-plate",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [serif.variable, sans.variable].join(" ");
