import Link from "next/link";
import { CommandTrigger } from "@/flavors/jacquard/components/command";
import { CustomizeTrigger } from "@/flavors/jacquard/components/customize";
import { TwillMark } from "@/flavors/jacquard/components/ui/twill-mark";

import { getSiteIdentity } from "@/lib/data";

import { ThemeToggle } from "./theme-toggle";

/**
 * The head of the sample book: the twill mark and the name, then Resume,
 * ⌘K, the loom switch and Customize. The pages themselves are the card
 * chain (`CardChain`), down the left edge or under this bar on phones.
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="relative z-20 border-b border-rule"
    >
      <div className="grid h-16 grid-cols-[1fr_auto] items-center gap-x-4 px-gutter">
        <Link
          href="/"
          className="flex min-h-14 items-center gap-3 justify-self-start font-display text-[0.9375rem] leading-none tracking-[0.16em] uppercase"
        >
          <TwillMark className="size-3.5" />
          {site.name}
        </Link>
        <div className="-mr-2 flex items-center gap-1 justify-self-end">
          <Link
            href="/resume"
            className="mr-1 hidden min-h-11 items-center px-1 text-sm font-medium sm:flex"
          >
            <span className="thread-link">Resume</span>
          </Link>
          <CommandTrigger />
          <ThemeToggle className="max-sm:hidden" />
          <CustomizeTrigger />
        </div>
      </div>
    </header>
  );
}
