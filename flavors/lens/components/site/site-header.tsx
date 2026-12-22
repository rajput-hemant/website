import Link from "next/link";
import { CommandTrigger } from "@/flavors/lens/components/command";
import { CustomizeTrigger } from "@/flavors/lens/components/customize";
import { Turret } from "@/flavors/lens/components/turret/turret";

import { getSiteIdentity } from "@/lib/data";

import { LensMark } from "./lens-mark";
import { ThemeToggle } from "./theme-toggle";

/**
 * A quiet rail: the name with its small lens mark, the objective turret
 * (every page, the current one in the beam), then search, illumination and
 * Customize. Below lg the turret drops to its own row.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20"
    >
      <div className="mx-auto grid max-w-[100rem] grid-cols-[1fr_auto] items-center gap-x-6 px-gutter lg:h-20 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link
          href="/"
          className="group flex min-h-16 items-center gap-3 justify-self-start"
        >
          <LensMark className="size-5 text-ink transition-transform duration-(--duration-slow) ease-(--ease-out) motion:fine:group-hover:rotate-[60deg]" />
          <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">
            {site.name}
          </span>
        </Link>
        <nav
          aria-label="Pages"
          className="col-span-2 row-start-2 -mx-gutter border-y border-line lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:border-0"
        >
          <Turret />
        </nav>
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <CommandTrigger />
          <ThemeToggle className="max-md:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
