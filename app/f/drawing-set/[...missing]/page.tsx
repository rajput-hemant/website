import type { Metadata } from "next";
import { notFound } from "next/navigation";

/** The same title as the 404 it renders, so the tab keeps it after hydration. */
export const metadata: Metadata = {
  title: "Sheet not found",
  robots: { index: false },
};

/** Any path the proxy sends here that this edition doesn't have: its own 404. */
export default function MissingPage() {
  notFound();
}
