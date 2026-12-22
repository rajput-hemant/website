import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/drawing-set/components/site";
import { sheets, sheetTotal } from "@/flavors/drawing-set/content";

export const metadata: Metadata = {
  title: "Sheet not found",
  robots: { index: false },
};

/**
 * The edition's 404 is the plan chest's empty state: one drawer pulled out
 * with nothing in its tray, and the sheet index to try instead. CSS 3D on
 * real DOM, the same chest as the projects index, no scene.
 */
export default function NotFound() {
  return (
    <Page className="mx-auto max-w-[88rem] px-gutter pt-12 pb-section md:pt-16">
      <p className="font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase">
        Sheet -- / {sheetTotal} · <span className="text-accent">404</span>
      </p>
      <h1 className="mt-4 font-display text-[clamp(2.75rem,1.5rem+4vw,5.5rem)] leading-[0.9] font-[540] tracking-[-0.018em] uppercase [font-stretch:62%]">
        Sheet not found in set
      </h1>
      <p className="mt-6 max-w-[48ch] text-lead text-ink-soft">
        This drawing was never issued, or it has been withdrawn. The drawer it
        would be filed in is empty.
      </p>

      <div className="chest mt-16 md:mt-20">
        <div className="chest-carcass">
          <span aria-hidden className="chest-top" />
          <div className="chest-drawer" data-open="">
            <div className="chest-front">
              <span aria-hidden className="chest-letter">
                ?
              </span>
              <span className="chest-label">
                <span className="chest-label-title">Not filed</span>
                <span className="chest-label-meta">0 sheets</span>
              </span>
              <span aria-hidden className="chest-handle">
                <span className="chest-handle-bar" />
              </span>
            </div>
            <div className="chest-tray">
              <span aria-hidden className="chest-tray-floor" />
              <nav
                aria-label="Sheet index"
                className="relative grid gap-6 px-5 py-10 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:py-14"
              >
                <p className="font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase">
                  <span className="text-accent">Note 1</span> This drawer is
                  empty. Every sheet that exists is in another one:
                </p>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {sheets.map((sheet) => (
                    <li key={sheet.href} className="border-b border-line">
                      <Link
                        href={sheet.href}
                        className="flex min-h-11 items-center gap-3 font-display text-[1rem] leading-none font-semibold tracking-[0.08em] text-ink-soft uppercase [font-stretch:72%] fine:hover:text-accent"
                      >
                        <span className="font-mono text-[0.625rem] text-ink-faint tabular-nums">
                          {sheet.sheet}
                        </span>
                        {sheet.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
