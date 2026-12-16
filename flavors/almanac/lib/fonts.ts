import { EB_Garamond, Fragment_Mono } from "next/font/google";

/*
 * The atlas face: Garamond, for titles, text and the tables, with real small
 * caps and lining, tabular figures. One variable file, preloaded.
 */
const garamond = EB_Garamond({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-garamond",
});

/* Its italic, for figure names and the second word of a title; not preloaded. */
const garamondItalic = EB_Garamond({
  subsets: ["latin"],
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-garamond-italic",
});

/* A small mono for catalogue numbers and coordinates. */
const mono = Fragment_Mono({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-fragment",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  garamond.variable,
  garamondItalic.variable,
  mono.variable,
].join(" ");
