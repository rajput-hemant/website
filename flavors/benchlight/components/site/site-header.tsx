import Link from "next/link";
import { CommandTrigger } from "@/flavors/benchlight/components/command";
import { CustomizeTrigger } from "@/flavors/benchlight/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * A quiet band across the top, like the shop's fascia: the name, the
 * four primary pages, then Resume, search, the light and Customize. Below
 * lg the nav takes its own row; the light stays on phones too.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "bn-header" }}
      className="relative z-30 bg-ground font-sans"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-20 lg:grid-cols-[1fr_auto_1fr]">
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
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks className="justify-between gap-2 sm:justify-start sm:gap-8" />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 text-sm font-medium sm:flex fine:hover:text-accent"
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
