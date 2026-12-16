import Link from "next/link";
import { CommandTrigger } from "@/flavors/kiln/components/command";
import { CustomizeTrigger } from "@/flavors/kiln/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The catalogue's running head: the name and the book's title, the four
 * rooms of the studio, then Resume, Search, the light and Customize. Below
 * lg the nav takes its own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20 border-b border-line bg-ground"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-[4.25rem] lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="grid min-h-14 auto-cols-max grid-flow-col content-center items-baseline gap-3 justify-self-start leading-none"
        >
          <span className="font-display text-[1.4375rem] font-semibold tracking-[-0.01em] text-ink">
            {site.name}
          </span>
          <span className="label max-sm:hidden">Kiln Book</span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0"
        >
          <NavLinks className="justify-between gap-2 sm:justify-start sm:gap-8" />
        </nav>
        <div className="-mr-2 flex items-center gap-1 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 text-sm font-medium text-soft transition-colors duration-(--duration-ui) sm:flex fine:hover:text-accent"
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
