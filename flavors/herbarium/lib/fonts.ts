import { IBM_Plex_Mono, Source_Serif_4 } from "next/font/google";

/* The text and display face: a book serif with an optical feel at every size. One variable file. */
const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-source-serif",
});

/* Its italic, for binomials and the second word of a title. Not preloaded. */
const serifItalic = Source_Serif_4({
  subsets: ["latin"],
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-source-serif-italic",
});

/* The typewriter of the specimen label: accession numbers, tags and captions. */
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  serif.variable,
  serifItalic.variable,
  mono.variable,
].join(" ");
