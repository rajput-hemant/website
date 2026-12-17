import { Instrument_Sans, Old_Standard_TT } from "next/font/google";

/* The catalogue's face: a nineteenth-century modern, for names, titles and reading. */
const serif = Old_Standard_TT({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-book",
});

/* The interface, labels and the figures' numbers: a quiet sans. */
const sans = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plate",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [serif.variable, sans.variable].join(" ");
