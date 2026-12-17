import { IBM_Plex_Mono, Source_Serif_4 } from "next/font/google";

/* The serif for names, titles and reading: a calm book face. */
const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-book",
});

/* The typewriter of the scanning log: labels, figures and controls. */
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  variable: "--font-log",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [serif.variable, mono.variable].join(" ");
