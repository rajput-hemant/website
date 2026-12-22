import Link from "next/link";
import { CommandTrigger } from "@/flavors/benchlight/components/command";
import { CustomizeTrigger } from "@/flavors/benchlight/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The shop's fascia: the name (home), the switchboard with a switch for
 * every page, then search, the light and Customize. Below xl the board
 * takes its own row and scrolls sideways if it must; the light stays on
 * phones too.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "bn-header" }}
      className="relative z-30 bg-ground font-sans"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter xl:h-22 xl:grid-cols-[auto_1fr_auto] xl:gap-x-8">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-[1.1875rem] tracking-[-0.01em]">
              {site.name}
            </span>
            <span className="label max-sm:hidden">Benchlight</span>
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="bn-board-scroll col-span-2 row-start-2 -mx-gutter overflow-x-auto px-gutter pb-3 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:mx-0 xl:overflow-visible xl:px-0 xl:pb-0"
        >
          <NavLinks className="xl:mx-auto" />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end xl:col-start-3 xl:row-start-1">
          <CommandTrigger />
          <ThemeToggle />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
