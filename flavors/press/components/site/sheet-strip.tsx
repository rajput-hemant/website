"use client";

import Link from "next/link";
import { sheets } from "@/flavors/press/content";
import { cn } from "@/flavors/press/lib/utils";

import { pad2 } from "@/lib/pad2";
import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/** Each sheet's patch on the strip: the colour bar a printer reads at the sheet's edge. */
const PATCH = [
  "bg-yellow",
  "bg-pink",
  "bg-blue",
  "overprint",
  "bg-pink",
  "bg-yellow",
  "bg-blue",
  "bg-ink",
];

/**
 * The colour control strip along the sheet's top edge, as the way through
 * the set: one patch per sheet, the current one solid, the rest a tint.
 * Pointing at a patch names its sheet in the margin. Wide screens only;
 * the Primary nav and the rail's stepper carry the same links everywhere.
 */
export function SheetStrip() {
  const pathname = usePublicPathname();
  return (
    <nav
      aria-label="Sheets"
      data-print="hide"
      className="sheet-strip fixed top-0 left-[calc(var(--spacing-m)+2rem)] z-50 hidden h-m items-center lg:flex"
    >
      <ul className="flex">
        {sheets.map((sheet, i) => {
          const current =
            sheet.href === "/"
              ? pathname === "/"
              : isActivePath(pathname, sheet.href);
          return (
            <li key={sheet.href}>
              <Link
                href={sheet.href}
                aria-current={current ? "page" : undefined}
                data-cursor={`Sheet ${sheet.n}`}
                className="group/patch relative grid h-m w-6 place-items-center outline-none"
              >
                <i
                  aria-hidden
                  className={cn(
                    "block size-[13px] transition-[opacity,scale] duration-(--duration-ui)",
                    PATCH[i % PATCH.length],
                    current
                      ? "scale-125"
                      : "opacity-30 group-hover/patch:opacity-100 group-focus-visible/patch:opacity-100"
                  )}
                />
                <span className="sr-only">
                  Sheet {sheet.n}, {sheet.label}
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-[calc(100%-0.375rem)] left-0 hidden bg-ink px-1.5 py-1 slug leading-none whitespace-nowrap text-paper group-hover/patch:block group-focus-visible/patch:block"
                >
                  {pad2(sheet.n)} {sheet.label}
                </span>
                <span
                  aria-hidden
                  className="absolute inset-x-1 bottom-1.5 hidden h-0.5 bg-ink group-focus-visible/patch:block"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
