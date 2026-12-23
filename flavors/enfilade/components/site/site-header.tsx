import Link from "next/link";
import { CommandTrigger } from "@/flavors/enfilade/components/command";
import { CustomizeTrigger } from "@/flavors/enfilade/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { PlanLeaflet } from "./plan-leaflet";
import { ThemeToggle } from "./theme-toggle";

/**
 * The lintel over the door: the name and the show's title, the four
 * galleries with their numerals, then the floor plan, Resume, ⌘K, the
 * house lights and Customize. Below lg the galleries drop to their own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20 border-b border-line bg-ground"
    >
      <div className="relative mx-auto grid max-w-[100rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-3">
            <span className="font-display text-[1.5rem] tracking-[-0.01em] whitespace-nowrap text-ink">
              {site.name}
            </span>
            {/* Where the nav shares the row (64rem up) the subtitle waits
                for room, so neither it nor the name wraps. */}
            <span className="smallcaps whitespace-nowrap max-md:hidden lg:max-[72rem]:hidden">
              Enfilade · a retrospective
            </span>
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks className="justify-between gap-2 sm:justify-start sm:gap-8" />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <PlanLeaflet />
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 smallcaps text-ink transition-colors duration-(--duration-ui) sm:flex fine:hover:text-patina"
          >
            Resume
          </Link>
          <CommandTrigger />
          <ThemeToggle />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
