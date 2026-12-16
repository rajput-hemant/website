import { Geist_Mono, Instrument_Sans } from "next/font/google";

/*
 * The product face: one variable grotesk for names, claims and reading, its
 * width axis narrowed for the big product titles. One file, preloaded.
 */
const instrument = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
  variable: "--font-instrument",
});

/* The datasheet's face: model numbers, spec tables, legends and readouts. */
const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [instrument.variable, geistMono.variable].join(
  " "
);
