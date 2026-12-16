import Link from "next/link";
import { CommandTrigger } from "@/flavors/device/components/command";
import { CustomizeTrigger } from "@/flavors/device/components/customize";
import { designation } from "@/flavors/device/lib/product";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The top rail of the sheet: the maker and the unit's designation, the four
 * numbered sections, then Resume, search, the finish switch and Customize.
 * Below lg the sections drop to their own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20 border-b border-line bg-ground"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex min-h-14 items-center gap-3 justify-self-start leading-none"
        >
          <span className="text-[0.9375rem] font-semibold tracking-[-0.01em]">
            {site.name}
          </span>
          <span
            aria-hidden
            className="rounded-[4px] bg-ink px-1.5 py-1 figure text-[0.6875rem] leading-none text-ground"
          >
            {designation(site.initials)}
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks className="justify-between gap-3 sm:justify-start sm:gap-8" />
        </nav>
        <div className="-mr-2 flex items-center gap-1 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 font-mono text-label-lg tracking-[0.06em] text-ink uppercase sm:flex fine:hover:text-signal-ink"
          >
            Resume
          </Link>
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
