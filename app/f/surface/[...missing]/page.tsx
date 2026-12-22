import type { Metadata } from "next";
import { notFound } from "next/navigation";

// A page that calls notFound() keeps its own metadata, so the 404 is titled here.
export const metadata: Metadata = {
  title: "No signal",
  robots: { index: false },
};

/** Any path the proxy sends here that this edition doesn't have: its own 404. */
export default function MissingPage() {
  notFound();
}
