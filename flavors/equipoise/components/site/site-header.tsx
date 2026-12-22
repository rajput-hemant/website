import Link from "next/link";
import { CommandTrigger } from "@/flavors/equipoise/components/command";
import { CustomizeTrigger } from "@/flavors/equipoise/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { NavMobile } from "./nav-mobile";
import { ThemeToggle } from "./theme-toggle";

/**
 * A single hairline across the top: the small mobile and the name, the
 * four primary pages, then Resume, search, the lights and Customize. Below
 * lg the nav takes its own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "eq-header" }}
      className="eq-header relative z-30 border-b border-line bg-ground"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter lg:h-16 lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex min-h-14 items-center gap-3.5 justify-self-start leading-none"
        >
          <NavMobile />
          <span className="flex items-baseline gap-2.5">
            <span className="text-[1.0625rem] font-semibold tracking-[-0.02em]">
              {site.name}
            </span>
            <span className="caption text-sm text-faint max-sm:hidden">
              Equipoise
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
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 text-sm font-medium sm:flex fine:hover:text-red"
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
