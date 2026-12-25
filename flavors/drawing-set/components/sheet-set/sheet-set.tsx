import type * as React from "react";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { RedlineToggle } from "./redline-toggle";
import { SheetTabsHold } from "./sheet-tabs-hold";

export type SetSheet = {
  /** The sheet code, e.g. "A-101"; also its fragment id, lower-cased. */
  code: string;
  title: string;
  body: React.ReactNode;
};

export const sheetId = (code: string) => code.toLowerCase();

/**
 * A case study as a set of numbered sheets (SHOWCASE 6.1), reached by a tab
 * strip of sheet codes. It is CSS only: each tab is a link to its sheet's
 * fragment and `:target` shows that sheet (the first with no fragment), so
 * it works at T0, keeps the URL shareable (`#a-301`), never shifts layout on
 * hydration, and prints every sheet, each on its own bordered page with
 * a title block at the foot. The Redline toggle overlays the
 * remarks layer (`[data-redline]` notes inside the sheets).
 */
export function SheetSet({
  sheets,
  label,
  drawing,
  className,
}: {
  sheets: SetSheet[];
  /** What the set is, for the sheet index's name. */
  label: string;
  /** The set's drawing number (e.g. "DWG 001"), for each sheet's title block. */
  drawing?: string;
  className?: string;
}) {
  return (
    <div className={cn("sheet-set", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line-strong">
        <nav
          aria-label={`${label}: sheets`}
          className="-mb-px max-w-full min-w-0"
        >
          <ol className="flex [scrollbar-width:none] overflow-x-auto">
            {sheets.map((sheet, i) => (
              <li key={sheet.code}>
                <a
                  href={`#${sheetId(sheet.code)}`}
                  data-sheet-tab={sheetId(sheet.code)}
                  data-first={i === 0 || undefined}
                  className="sheet-tab"
                >
                  <span className="font-mono text-mono-xs tracking-[0.08em] tabular-nums">
                    {sheet.code}
                  </span>
                  <span className="font-display text-[0.9375rem] leading-none font-semibold tracking-[0.06em] uppercase [font-stretch:72%]">
                    {sheet.title}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <RedlineToggle />
        <SheetTabsHold />
      </div>
      <div className="sheet-panels">
        {sheets.map((sheet, i) => (
          <section
            key={sheet.code}
            id={sheetId(sheet.code)}
            aria-labelledby={`${sheetId(sheet.code)}-title`}
            data-first={i === 0 || undefined}
            className="sheet-panel"
          >
            <h2
              id={`${sheetId(sheet.code)}-title`}
              className="flex items-baseline gap-4 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase"
            >
              <span className="text-accent tabular-nums">{sheet.code}</span>
              <span>{sheet.title}</span>
              <span className="ml-auto text-ink-faint tabular-nums">
                {i + 1} of {sheets.length}
              </span>
            </h2>
            <div className="mt-6">{sheet.body}</div>
            {/* On paper each sheet is its own page, bordered, with its
                title block at the foot on the right; it repeats the
                facts above, so it is out of the accessibility tree. */}
            <div aria-hidden className="sheet-title-block">
              <span className="sheet-title-block-cell">
                <span>Project</span>
                <b>{label}</b>
              </span>
              <span className="sheet-title-block-cell">
                <span>Sheet</span>
                <b>{sheet.title}</b>
              </span>
              <span className="sheet-title-block-cell">
                <span>No.</span>
                <b>{sheet.code}</b>
              </span>
              <span className="sheet-title-block-cell">
                <span>Drawing</span>
                <b>{drawing ?? "-"}</b>
              </span>
              <span className="sheet-title-block-cell">
                <span>Of</span>
                <b>
                  {i + 1} / {sheets.length}
                </b>
              </span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/**
 * A paper-space viewport: a framed window onto the drawing, labelled with
 * its number and scale. `children` is the model space it shows.
 */
export function Viewport({
  n,
  scale = "1:1",
  caption,
  className,
  children,
}: {
  n: number;
  scale?: string;
  caption: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className={cn("relative", className)}>
      <div className="relative overflow-hidden border border-line-strong bg-sheet-deep">
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-1 border-r border-b border-line-strong bg-sheet-deep px-2 py-1 font-mono text-[0.625rem] tracking-[0.08em] text-ink-faint uppercase"
        >
          VP-{n} · {scale}
        </span>
      </div>
      <figcaption className="mt-2.5 flex gap-3 font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase">
        <span className="text-ink-soft">
          View {String.fromCharCode(64 + n)}
        </span>
        <span>{caption}</span>
      </figcaption>
    </figure>
  );
}

/**
 * A redline remark: the author's markup over the drawing, drawn in the accent
 * like a checker's pen. Hidden until the Redline layer is on, and read in
 * full by screen readers as an aside either way.
 */
export function Redline({
  n,
  className,
  children,
}: {
  n: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <aside
      data-redline
      aria-label={`Redline ${n}`}
      className={cn("redline-note", className)}
    >
      <span aria-hidden className="redline-bubble">
        {n}
      </span>
      <span className="redline-text">{children}</span>
    </aside>
  );
}
