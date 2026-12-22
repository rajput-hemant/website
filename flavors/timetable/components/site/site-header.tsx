import Link from "next/link";
import { CommandTrigger } from "@/flavors/timetable/components/command";
import { CustomizeTrigger } from "@/flavors/timetable/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { PlatformSign } from "./platform-sign";

/**
 * The overhead sign band: the station mark and name, the platform nav, then
 * Resume, ⌘K and customize. Below 56rem the nav drops to a second row of
 * four equal platforms. Sticky, pure CSS.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-site-header
      data-dark-surface
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-30 bg-sign text-on-sign dark:shadow-[inset_0_-1px_0_var(--color-rule)]"
    >
      <div className="mx-auto grid max-w-[100rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-2 justify-self-start sm:gap-4 lg:col-start-1">
          <Link
            href="/"
            className="flex min-h-14 items-center gap-2.5 text-base leading-none font-bold tracking-[-0.005em] whitespace-nowrap sm:gap-3 sm:text-[1.0625rem]"
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-[4px] bg-signal pt-0.5 text-sm leading-none font-extrabold tracking-[-0.02em] text-signal-ink"
            >
              {site.initials}
            </span>
            <span className="pt-0.5">{site.name}</span>
          </Link>
          <span aria-hidden className="h-6 w-px bg-white/20 max-sm:hidden" />
          <PlatformSign />
        </div>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter border-t border-white/15 px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:border-0 lg:px-0"
        >
          <NavLinks className="grid grid-cols-4 gap-0 lg:flex" />
        </nav>
        <div className="-mr-2 flex items-center gap-1 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="flex min-h-11 items-center px-2 pt-0.5 text-[0.9375rem] max-sm:hidden leading-none font-semibold text-on-sign transition-[color] duration-150 fine:hover:text-signal"
          >
            Resume
          </Link>
          <CommandTrigger />
          <CustomizeTrigger className="border-0 text-on-sign aria-expanded:text-signal fine:hover:text-signal" />
        </div>
      </div>
    </header>
  );
}
