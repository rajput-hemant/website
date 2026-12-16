import { Cormorant_Garamond, Ysabeau_Office } from "next/font/google";

/*
 * Two faces by one hand (Christian Thalmann): Cormorant Garamond for titles
 * and catalogue numbers, Ysabeau Office, its humanist sans, for everything
 * you read. Both are single variable files.
 */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-cormorant",
});

/* Its italic, for the second word of a title; not preloaded. */
const cormorantItalic = Cormorant_Garamond({
  subsets: ["latin"],
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-cormorant-italic",
});

const ysabeau = Ysabeau_Office({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ysabeau",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  cormorant.variable,
  cormorantItalic.variable,
  ysabeau.variable,
].join(" ");
