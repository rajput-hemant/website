import Link from "next/link";
import { CommandTrigger } from "@/flavors/surface/components/command/command-trigger";
import { model } from "@/flavors/surface/content";

import { getSiteIdentity } from "@/lib/data";

import { ChannelDisplay } from "./select-bank";
import { EditionSwitch, MotionSwitch } from "./switches";

/**
 * The top rail of the faceplate: the model badge, the channel display, then
 * ⌘K and the edition and motion switches. Channels are selected on the bank
 * along the bottom edge (`SelectBank`).
 */
export async function SiteHeader() {
  const site = await getSiteIdentity();
  return (
    <header
      data-print="hide"
      style={{ viewTransitionName: "site-header" }}
      className="seam-b sticky top-0 z-40 grid h-(--header-height) grid-cols-[1fr_auto] items-center gap-x-4 bg-plate px-4 md:grid-cols-[1fr_auto_1fr] md:px-6 md:py-0 lg:px-12"
    >
      <Link
        href="/"
        data-channel={0}
        className="flex min-h-11 items-center gap-3 justify-self-start font-display text-[1.0625rem] leading-none tracking-[0.01em]"
      >
        {site.name}
        <span
          aria-hidden
          className="hidden rounded-[3px] border border-ink-2 px-1.5 pt-[5px] pb-1 text-[0.6875rem] leading-none tracking-[0.16em] text-ink-2 sm:inline"
        >
          {model(site.initials)}
        </span>
      </Link>

      <ChannelDisplay className="hidden justify-self-center md:flex" />

      <div className="flex items-center gap-2.5 justify-self-end sm:gap-3 lg:gap-[18px]">
        <CommandTrigger className="max-md:size-10 max-md:px-0" />
        <EditionSwitch compact />
        <MotionSwitch compact />
      </div>
    </header>
  );
}
