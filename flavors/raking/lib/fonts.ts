import { Hedvig_Letters_Serif, Red_Hat_Text } from "next/font/google";

/* The serif for names, titles and reading: calm, open, with optical sizes. */
const serif = Hedvig_Letters_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-letters",
});

/* The quiet sans for labels, figures and controls. */
const sans = Red_Hat_Text({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  variable: "--font-text",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [serif.variable, sans.variable].join(" ");
