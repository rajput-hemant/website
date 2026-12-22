import type { Metadata } from "next";
import { notFound } from "next/navigation";

/** The 404's own title; `not-found.tsx` cannot export metadata. */
export const metadata: Metadata = {
  title: "Spoiled sheet",
  robots: { index: false },
};

/** Any path the proxy sends here that this edition doesn't have: its own 404. */
export default function MissingPage() {
  notFound();
}
