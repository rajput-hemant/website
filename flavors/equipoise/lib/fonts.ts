import { Inter_Tight, Source_Serif_4 } from "next/font/google";

/* The grotesk for everything set: names, titles, text and labels. One variable file. */
const grotesk = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-grotesk",
});

/* The wall label's serif italic, for captions. */
const caption = Source_Serif_4({
  subsets: ["latin"],
  style: "italic",
  weight: "400",
  display: "swap",
  variable: "--font-caption",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [grotesk.variable, caption.variable].join(" ");
