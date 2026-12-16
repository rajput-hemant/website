import Link from "next/link";
import { CommandTrigger } from "@/flavors/runout/components/command";
import { CustomizeTrigger } from "@/flavors/runout/components/customize";
import { imprint } from "@/flavors/runout/lib/release";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The label's masthead: the name and the imprint, the four pages, then
 * Resume, search, the theme and Customize. Below lg the nav takes its own
 * row, scrolling sideways if it must.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "ro-header" }}
      className="relative z-20"
    >
      <div className="mx-auto grid max-w-[100rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-[4.5rem] lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex min-h-14 items-baseline gap-3 justify-self-start leading-none"
        >
          <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">
            {site.name}
          </span>
          <span className="mono max-sm:hidden">
            {imprint(site.initials)} Records
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-y border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2.5 text-sm text-soft transition-colors duration-(--duration-ui) sm:flex fine:hover:text-ink"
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
