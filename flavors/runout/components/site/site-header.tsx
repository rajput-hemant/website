import Link from "next/link";
import { CommandTrigger } from "@/flavors/runout/components/command";
import { CustomizeTrigger } from "@/flavors/runout/components/customize";
import { labelName } from "@/flavors/runout/lib/release";

import { getSiteIdentity } from "@/lib/data";

import { ThemeToggle } from "./theme-toggle";

/**
 * The masthead over the page: the name and the imprint on the left, search,
 * the theme and Customize on the right. The pages themselves are spines on
 * the shelf beside it.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "ro-header" }}
      className="relative z-20"
    >
      <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-x-4 px-gutter lg:h-[4.5rem]">
        <Link
          href="/"
          className="flex min-h-14 items-center gap-3 leading-none"
        >
          <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">
            {site.name}
          </span>
          <span className="mono max-sm:hidden">{labelName(site.initials)}</span>
        </Link>
        <div className="-mr-2 flex items-center gap-0.5">
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
