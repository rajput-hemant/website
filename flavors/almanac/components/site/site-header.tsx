import Link from "next/link";
import { CommandTrigger } from "@/flavors/almanac/components/command";
import { CustomizeTrigger } from "@/flavors/almanac/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The almanac's head: the owner's name and the almanac's year on the left,
 * search, the sky toggle and Customize on the right, and under the thick
 * and thin rule the date ring's scale with every plate, I to VII. On a
 * phone the scale scrolls sideways under the head.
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
      <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-x-4 px-gutter">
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
        <div className="-mr-2 flex items-center gap-0.5">
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
      <div className="mx-auto max-w-[90rem] px-gutter">
        <div aria-hidden className="h-[6px] border-t-2 border-b border-ink" />
        <nav
          aria-label="Plates"
          className="-mx-gutter [scrollbar-width:none] overflow-x-auto px-gutter"
        >
          <NavLinks className="min-w-max" />
        </nav>
      </div>
    </header>
  );
}
