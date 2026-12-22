import Link from "next/link";
import { CommandTrigger } from "@/flavors/calibre/components/command";
import { CustomizeTrigger } from "@/flavors/calibre/components/customize";
import { calibre } from "@/flavors/calibre/lib/movement";

import { getSiteIdentity } from "@/lib/data";

import { NavLinks } from "./nav-links";
import { ResumeLink } from "./resume-link";
import { ThemeToggle } from "./theme-toggle";

/**
 * The case round the whole viewport. The page scrolls in a rounded window;
 * the band round it is the bezel. Its top carries the name and the
 * calibre, Resume, ⌘K, the side of the watch and Customize; the four pages
 * sit at their hour marks on the band itself (`NavLinks`): XII at the top,
 * III on the right, VI at the bottom and IX on the left. On a phone the
 * marks gather in a bar at the bottom of the case, under the thumb.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <>
      {/* The window's edge: a hairline and a rounded inner corner, with the
          band painted round it. Decorative, and never in the way of a click. */}
      <div aria-hidden data-print="hide" className="case-window" />
      <div aria-hidden data-print="hide" className="case-ticks" />
      <header
        data-print="hide"
        data-site-header
        style={{ viewTransitionName: "site-header" }}
        className="fixed inset-x-0 top-0 z-40 h-14"
      >
        <div className="mx-auto grid h-full grid-cols-[1fr_auto] items-center gap-x-4 px-4 md:grid-cols-[1fr_auto_1fr] md:px-7">
          <Link
            href="/"
            className="flex min-h-11 items-center justify-self-start leading-none"
          >
            <span className="flex items-baseline gap-3">
              <span className="spec text-spec-lg font-bold tracking-[0.18em] text-ink">
                {site.name}
              </span>
              <span className="numeral-italic text-[1.0625rem] text-soft max-sm:hidden">
                Cal. {calibre(site.initials)}
              </span>
            </span>
          </Link>
          <NavLinks />
          <div className="-mr-2 flex items-center gap-1 justify-self-end md:col-start-3">
            <ResumeLink className="hidden sm:flex" />
            <CommandTrigger />
            <ThemeToggle className="max-sm:hidden" />
            <CustomizeTrigger />
          </div>
        </div>
      </header>
    </>
  );
}
