import { Instrument_Sans, Instrument_Serif } from "next/font/google";

/* The wall text: titles, the name and catalogue numerals. One weight, roman. */
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-serif",
});

/* Its italic: every work's title is set in italic, as in a catalogue. */
const serifItalic = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  variable: "--font-serif-italic",
});

/* The label face, for reading and for the small caps of wall labels. One variable file. */
const sans = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-face",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  serif.variable,
  serifItalic.variable,
  sans.variable,
].join(" ");
