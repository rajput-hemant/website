import Link from "next/link";
import { CommandTrigger } from "@/flavors/herbarium/components/command";
import { CustomizeTrigger } from "@/flavors/herbarium/components/customize";

import { getSiteIdentity } from "@/lib/data";

import { ThemeToggle } from "./theme-toggle";

/**
 * The cabinet's spine label: the collector's name and herbarium code, then
 * the command menu, the light and Customize. The pages are the cabinet's
 * index tabs (`cabinet-tabs.tsx`), filed below it.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20 bg-ground"
    >
      <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-x-4 px-gutter lg:h-16">
        <Link
          href="/"
          className="group flex min-h-14 items-center leading-none"
        >
          <span className="flex items-baseline gap-3">
            <span className="text-[1.1875rem] tracking-[-0.01em] text-ink">
              {site.name}
            </span>
            <span className="label max-sm:hidden">Herb. {site.initials}</span>
          </span>
        </Link>
        <div className="-mr-2 flex items-center gap-1">
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
