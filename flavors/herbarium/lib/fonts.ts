import { IBM_Plex_Mono, Source_Serif_4 } from "next/font/google";

/* The text and display face: a book serif with an optical feel at every size. One variable file. */
const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-source-serif",
});

/*
 * Its italic, for binomials and the second word of a title. Preloaded: a
 * first screen's title nearly always carries it, and swapping it in late
 * moved the title. Only the weight the italic is set in (400), so the file
 * is a static cut, not the whole variable range.
 */
const serifItalic = Source_Serif_4({
  subsets: ["latin"],
  style: "italic",
  weight: "400",
  display: "swap",
  variable: "--font-source-serif-italic",
});

/* The typewriter of the specimen label: accession numbers, tags and captions. */
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-plex-mono",
});

/*
 * The typewriter's heavier strike, set only on the vasculum's bolt (a fixed
 * round, so its swap moves nothing). Not preloaded, which keeps three
 * preloads in all.
 */
const monoMedium = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  preload: false,
  variable: "--font-plex-mono-medium",
});

/** Class names that define the font CSS variables; put them on <html>. */
export const fontVariables = [
  serif.variable,
  serifItalic.variable,
  mono.variable,
  monoMedium.variable,
].join(" ");
