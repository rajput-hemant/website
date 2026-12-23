import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/equipoise/components/site/page";
import { pages } from "@/flavors/equipoise/content";
import { cssVars } from "@/flavors/equipoise/lib/utils";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * The hall's empty state: the wire comes down from the ceiling to an empty
 * hook, the arm it held is tipped right over, and the sheet lies on the
 * floor. Static, so it needs no scene and prints. Below, every page that
 * still hangs, each on its own wire from one rod.
 */
function EmptyHook() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 600 300"
      preserveAspectRatio="xMidYMax meet"
      className="eq-empty block h-auto w-full"
    >
      <g className="eq-empty-ink">
        <path strokeWidth="1.2" d="M300 0 V150" />
        <path strokeWidth="1.2" d="M300 150 q0 14 -9 14 q-9 0 -9 -9" />
        <path strokeWidth="2.4" d="M186 290 Q300 262 436 236" />
        <path strokeWidth="1.2" d="M436 236 V252" />
      </g>
      <path className="eq-empty-floor" d="M0 292 H600" />
      <path
        className="fill-paint-red"
        d="M60 292 C70 276 132 272 168 284 C176 288 172 292 166 292 Z"
      />
      <path
        className="fill-paint-blue"
        d="M436 252 C466 250 478 278 466 292 L404 292 C394 276 410 254 436 252 Z"
      />
    </svg>
  );
}

/** As many rows as seven a row needs, then as even as they go. */
const PER_ROW = Math.ceil(pages.length / Math.ceil(pages.length / 7));

export default function NotFound() {
  return (
    <Page>
      <div className="eq-wall">
        <div className="mx-auto max-w-[72rem] px-gutter">
          <EmptyHook />
        </div>
      </div>
      <div className="mx-auto max-w-[72rem] px-gutter pt-12 text-center">
        <p className="label">Not found · 404</p>
        <h1 className="mt-5 text-title">Nothing hangs here</h1>
        <p className="mx-auto mt-6 max-w-[38ch] text-lead text-soft">
          The hook at this address is empty; whatever hung from it has come
          down. Every page that still balances hangs below.
        </p>
      </div>
      <nav aria-label="Pages" className="mx-auto mt-14 max-w-[72rem] px-gutter">
        <ul
          className="eq-tags"
          style={cssVars({ "--per-row": String(PER_ROW) })}
        >
          {pages.map((entry) => (
            <li key={entry.href}>
              <Link href={entry.href} className="eq-tag-link">
                <span className="text-lead font-medium">{entry.label}</span>
                <span aria-hidden className="caption text-sm text-soft">
                  {entry.part}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Page>
  );
}
