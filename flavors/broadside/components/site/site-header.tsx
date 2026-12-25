import Link from "next/link";
import { CommandTrigger } from "@/flavors/broadside/components/command";
import { CustomizeTrigger } from "@/flavors/broadside/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks, RunningHead } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The masthead: the name, the running head (the sheet being read), then
 * Resume, ⌘K, the stock and Customize. Sticky from lg up. The four numbered
 * sheets are a row under it on smaller screens and sit in the viewport's
 * corners from lg up.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-30 border-b border-line bg-ground/85 backdrop-blur-md lg:sticky lg:top-0"
    >
      <div className="mx-auto grid max-w-[110rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          data-cursor="Home"
          className="group flex min-h-14 items-center gap-3 justify-self-start leading-none"
        >
          <span
            aria-hidden
            className="size-3 rounded-full bg-signal shadow-[0_0_0_1px_var(--color-line-strong)] transition-transform duration-300 ease-out fine:group-hover:scale-[1.6]"
          />
          <span className="figure text-[0.9375rem] tracking-[0.04em] uppercase">
            {site.name}
          </span>
        </Link>
        <div className="hidden justify-self-center lg:block">
          <RunningHead />
        </div>
        <div className="-mr-2 flex items-center gap-1 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-3 meta text-meta-lg text-ink sm:flex fine:hover:text-signal-ink"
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

/**
 * The four numbered sheets, outside the masthead: the masthead's blur would
 * otherwise become the containing block of the corner links, which are
 * fixed from lg up. Below lg it is a plain row under the masthead.
 */
export function SheetNav() {
  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      className="relative z-30 overflow-x-auto border-b border-line px-gutter max-lg:bg-ground lg:h-0 lg:overflow-visible lg:border-0 lg:p-0"
    >
      <NavLinks />
    </nav>
  );
}
