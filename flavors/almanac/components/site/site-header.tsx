import Link from "next/link";
import { CommandTrigger } from "@/flavors/almanac/components/command";
import { CustomizeTrigger } from "@/flavors/almanac/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The almanac's head rule: the owner's name as the title and the almanac's
 * year, the four primary plates, then Resume, search, the sky toggle and
 * Customize. Below lg the plates drop to their own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  const year = new Date().getFullYear();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "almanac-header" }}
      className="relative z-20 bg-ground"
    >
      <div className="mx-auto grid max-w-[90rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-2.5">
            <span className="text-[1.3125rem] tracking-[-0.005em] text-ink">
              {site.name}
            </span>
            <span className="italic-serif text-[1rem] text-faint max-sm:hidden">
              Almanac for {year}
            </span>
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks className="justify-between gap-3 sm:justify-start sm:gap-8" />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 caps text-[1.0625rem] text-ink sm:flex fine:hover:text-accent"
          >
            Resume
          </Link>
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
      <div aria-hidden className="mx-auto max-w-[90rem] px-gutter">
        <div className="h-[6px] border-t-2 border-b border-ink" />
      </div>
    </header>
  );
}
