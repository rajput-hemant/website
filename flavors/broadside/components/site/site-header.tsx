import Link from "next/link";
import { CommandTrigger } from "@/flavors/broadside/components/command";
import { CustomizeTrigger } from "@/flavors/broadside/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * The running head: the name set like a masthead, the four sheets, then
 * Resume, ⌘K, the stock and Customize. Sticky from lg up; below that the nav
 * drops to its own row and scrolls away with the page.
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
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 -mx-gutter overflow-x-auto border-t border-line px-gutter pb-1 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0 lg:pb-0"
        >
          <NavLinks className="-ml-3 justify-between sm:justify-start lg:ml-0" />
        </nav>
        <div className="-mr-2 flex items-center gap-1 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-3 meta text-meta-lg text-ink sm:flex fine:hover:text-signal-ink"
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
