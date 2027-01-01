import dynamic from "next/dynamic";

/*
 * The plates and the bed's poster, with the grower that draws them, in a
 * chunk of their own: the server renders them into the page as ever, and
 * the browser fetches the chunk beside the page's script (preloaded, not in
 * its first load) and hydrates them when it is in. A sheet chosen or
 * carried to later draws as soon as the chunk is in; until then its slot
 * keeps its size, empty.
 */

/** A sheet's plate for `board`; `onReady` runs once it is in the page. */
export const LazyPlate = dynamic(() =>
  import("./drawn-sheet").then((mod) => mod.SheetPlate)
);

/** A sheet's scale bar of one season. */
export const LazyScale = dynamic(() =>
  import("./drawn-sheet").then((mod) => mod.SheetScale)
);

/** The bed's poster: every plant in one row on its soil. */
export const LazyBedPoster = dynamic(() =>
  import("./drawn-sheet").then((mod) => mod.BedPoster)
);
