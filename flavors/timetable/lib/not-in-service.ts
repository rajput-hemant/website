import type { Metadata } from "next";

/** The 404's metadata: the board reads "Not in service", and so does the tab. */
export const notInService: Metadata = {
  title: "Not in service",
  robots: { index: false },
};

/**
 * A dynamic route's metadata, or the 404's when the record is missing (the
 * shared loaders answer `{}`), so `/projects/nope` is titled like the page
 * it renders rather than with the bare site name.
 */
export const orNotInService = (metadata: Metadata): Metadata =>
  Object.keys(metadata).length > 0 ? metadata : notInService;
