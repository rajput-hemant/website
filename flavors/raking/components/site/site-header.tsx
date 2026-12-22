import Link from "next/link";
import { CommandTrigger } from "@/flavors/raking/components/command";
import { CustomizeTrigger } from "@/flavors/raking/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { SteppingStones } from "./stepping-stones";
import { ThemeToggle } from "./theme-toggle";

/**
 * A quiet band across the top: the name, then Resume, search, the light
 * and Customize. The pages are stepping stones: down the left edge from
 * 1024px (fixed, under this band), in a row beneath it below that.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "rl-header" }}
      className="relative z-30 bg-ground font-sans"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-20">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-[1.1875rem] tracking-[-0.01em]">
              {site.name}
            </span>
            <span className="label max-sm:hidden">Raking Light</span>
          </span>
        </Link>
        <SteppingStones className="col-span-2 row-start-2 -mx-gutter border-t border-line px-gutter" />
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 text-sm font-medium sm:flex fine:hover:text-accent"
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
