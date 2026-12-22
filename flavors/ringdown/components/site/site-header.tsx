import Link from "next/link";
import { CommandTrigger } from "@/flavors/ringdown/components/command";
import { CustomizeTrigger } from "@/flavors/ringdown/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { PlateRuler } from "./plate-ruler";
import { ThemeToggle } from "./theme-toggle";

/**
 * A quiet band across the top: the name, then Resume, search, the light
 * and Customize; under it the plate ruler, which is the navigation.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "rd-header" }}
      className="relative z-30 bg-ground font-sans"
    >
      <div className="mx-auto grid max-w-[104rem] grid-cols-[1fr_auto] items-center gap-x-4 px-gutter">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-[1.1875rem] tracking-[-0.01em]">
              {site.name}
            </span>
            <span className="label max-sm:hidden">Ringdown</span>
          </span>
        </Link>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end">
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
      <PlateRuler />
    </header>
  );
}
