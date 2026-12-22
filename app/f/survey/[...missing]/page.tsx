import type { Metadata } from "next";
import { notFound } from "next/navigation";

/** The same title as the 404 itself, which a page that calls notFound() would otherwise lose. */
export const metadata: Metadata = {
  title: "Unsurveyed",
  robots: { index: false },
};

/** Any path the proxy sends here that this edition doesn't have: its own 404. */
export default function MissingPage() {
  notFound();
}
