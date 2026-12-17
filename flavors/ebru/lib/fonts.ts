import { Instrument_Sans, Libre_Caslon_Text } from "next/font/google";

/*
 * The book's face: Caslon, the roman of the eighteenth-century books whose
 * boards and endpapers were marbled, for names, titles and reading.
 */
const serif = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-book",
});

/* The tickets' hand, for labels, numbers and the interface: a plain sans. */
const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
  variable: "--font-ticket",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [serif.variable, sans.variable].join(" ");
