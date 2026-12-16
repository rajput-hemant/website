import { DM_Mono, Inter_Tight } from "next/font/google";

/* The grotesk for everything you read and every title, light at size. One variable file. */
const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
});

/* Catalogue numbers, matrix numbers, credits and dates. */
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-dm-mono",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [interTight.variable, dmMono.variable].join(" ");
