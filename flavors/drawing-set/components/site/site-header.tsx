import Link from "next/link";
import { CommandTrigger } from "@/flavors/drawing-set/components/command";
import { CustomizeTrigger } from "@/flavors/drawing-set/components/customize";

import { getSiteIdentity } from "@/lib/data";

/**
 * The sheet header: wordmark, then Resume, ⌘K and customize. The sheets are
 * listed by the title block in the bottom right (SheetIndex; the dock below
 * 768px). Sticky under the frame's top band, pure CSS.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-site-header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-(--frame-inset) z-20 flex h-13 items-center justify-between gap-2 border-b border-line bg-ground px-4 md:top-[calc(var(--frame-inset)+0.875rem)] md:h-15 md:gap-4 md:px-12"
    >
      <Link
        href="/"
        data-magnetic
        data-cursor="Home"
        className="min-h-11 items-center font-display text-lg leading-none font-[620] tracking-[0.03em] whitespace-nowrap [font-stretch:66%] md:justify-self-start"
      >
        {site.name}
      </Link>

      <div className="-mr-2 flex items-center gap-1 md:justify-self-end">
        <Link
          href="/resume"
          data-magnetic
          className="min-h-11 items-center px-2 font-display text-[0.8125rem] leading-none font-semibold tracking-[0.09em] text-ink-soft uppercase [font-stretch:72%] transition-colors duration-200 fine:hover:text-ink"
        >
          Resume
        </Link>
        <CommandTrigger />
        <CustomizeTrigger />
      </div>
    </header>
  );
}
