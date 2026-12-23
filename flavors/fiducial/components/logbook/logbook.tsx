import type * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

/** A person's initials, as a scanner signs an entry: up to three capitals. */
export function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((word) => word.match(/\p{L}/u)?.[0] ?? "")
    .filter(Boolean);
  return letters.slice(0, 3).join("").toUpperCase() || "?";
}

/**
 * The scanner's logbook: a ruled page with a margin rule, the columns'
 * heads typed once at the top, and the entries in sections. Each section
 * is a heading and an ordered list of entries: real headings and lists for
 * assistive tech, ruled lines for the eye.
 */
export function Logbook({
  heads,
  children,
  folio,
  className,
}: {
  /** The column heads, typed across the top of the page. */
  heads: readonly [string, string, string];
  children: React.ReactNode;
  /** The page's number, at its foot. */
  folio: string;
  className?: string;
}) {
  return (
    <div className={cn("fd-logbook", className)}>
      <div aria-hidden className="fd-logbook-heads">
        <span>{heads[0]}</span>
        <span>{heads[1]}</span>
        <span>{heads[2]}</span>
      </div>
      {children}
      <p aria-hidden className="fd-logbook-folio">
        {folio}
      </p>
    </div>
  );
}

/** One section of the logbook: its heading in the margin, then its entries. */
export function LogSection({
  id,
  anchor,
  title,
  children,
}: {
  id: string;
  /** The section's own id, for the contents to link to. */
  anchor?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={anchor}
      aria-labelledby={id}
      className="fd-log-section scroll-mt-8"
    >
      <h2 id={id} className="fd-log-section-title">
        {title}
      </h2>
      <ol className="fd-ledger">{children}</ol>
    </section>
  );
}

/** One ruled line: when, what, and whose initials. */
export function LogEntry({
  when,
  initials,
  children,
  id,
}: {
  when: React.ReactNode;
  initials: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <li id={id} className="fd-ledger-row">
      <span className="fd-ledger-when">{when}</span>
      <div className="fd-ledger-entry">{children}</div>
      <span aria-hidden className="fd-ledger-init">
        {initials}
      </span>
    </li>
  );
}
