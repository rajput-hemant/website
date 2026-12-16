import { Anybody, Instrument_Sans, Instrument_Serif } from "next/font/google";

/* The display face: a variable grotesque whose width axis the kinetic type plays. */
const anybody = Anybody({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
  variable: "--font-anybody",
});

/* The text face: one variable file, weight only. */
const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-instrument",
});

/* The editorial italic for the odd word in a headline; never preloaded. */
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-instrument-serif",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  anybody.variable,
  instrument.variable,
  serif.variable,
].join(" ");
