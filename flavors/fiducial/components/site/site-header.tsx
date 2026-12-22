import Link from "next/link";
import { CommandTrigger } from "@/flavors/fiducial/components/command";
import { CustomizeTrigger } from "@/flavors/fiducial/components/customize";
import { filmNumbers } from "@/flavors/fiducial/lib/chamber/model";
import { collection } from "@/flavors/fiducial/lib/collection";

import { getProjects, getSiteIdentity } from "@/lib/data";

import { NavGate } from "./nav-gate";
import { ThemeToggle } from "./theme-toggle";

/**
 * The film gate across the top: the name, the gate with the four primary
 * pages at its fiducial crosses and the frame counter and advance lever
 * between them, then Resume, search, the light and Customize. Below lg the
 * gate takes its own row, full width.
 */
export async function SiteHeader() {
  const [site, projects] = await Promise.all([
    getSiteIdentity(),
    getProjects(),
  ]);
  const { roll } = filmNumbers(collection(projects).sources);
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "fd-header" }}
      className="relative z-30 bg-ground font-sans"
    >
      <div className="mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-gutter lg:min-h-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)_minmax(0,1fr)]">
        <Link
          href="/"
          className="flex min-h-14 items-center justify-self-start leading-none"
        >
          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-[1.1875rem] tracking-[-0.01em]">
              {site.name}
            </span>
            <span className="label max-sm:hidden">Fiducial</span>
          </span>
        </Link>
        <NavGate
          roll={roll}
          className="col-span-2 row-start-2 mb-3 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mb-0"
        />
        <div className="-mr-2 flex items-center gap-0.5 justify-self-end lg:col-start-3 lg:row-start-1">
          <Link
            href="/resume"
            className="hidden min-h-11 items-center px-2 text-sm font-medium sm:flex fine:hover:text-accent"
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
