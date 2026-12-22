"use client";

import * as React from "react";

const noop = () => () => {};

/** "17.12.26": a proof date in the European order printers use. */
export function formatProofDate(date: Date, year: "2-digit" | "numeric") {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year,
  })
    .format(date)
    .replaceAll("/", ".");
}

/**
 * Today's date as the proof date. The server prints the build's date (the
 * same width, so nothing shifts) and the browser corrects it on hydration,
 * so a static page never shows a stale proof date.
 */
export function ProofDate({
  printed,
  year = "2-digit",
}: {
  /** The date the page was rendered with, as an ISO string. */
  printed: string;
  year?: "2-digit" | "numeric";
}) {
  return React.useSyncExternalStore(
    noop,
    () => formatProofDate(new Date(), year),
    () => formatProofDate(new Date(printed), year)
  );
}
