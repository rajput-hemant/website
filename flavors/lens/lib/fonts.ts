import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

/* The voice: one variable grotesk, light and large for titles, plain for text. */
const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

/* The bench's micro type: plate numbers, indices, dates and labels. */
const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

/* One italic for a single word in a title; not preloaded, so two preloads stay. */
const serifItalic = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-instrument-italic",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  geist.variable,
  geistMono.variable,
  serifItalic.variable,
].join(" ");
