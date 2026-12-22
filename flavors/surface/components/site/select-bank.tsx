"use client";

import Link from "next/link";
import { channelFor, channels } from "@/flavors/surface/content";
import { cn } from "@/flavors/surface/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

/**
 * The channel select bank along the bottom edge, like the row of select
 * keys under a mixer's faders: one key per channel, its lamp lit on the
 * channel you are on. Phones carry the five primary channels; the rest are
 * on the rear panel (the footer) and in ⌘K. `data-channel` lets the home
 * selector knob turn to a key on hover.
 */
export function SelectBank() {
  const current = channelFor(usePublicPathname())?.href;

  return (
    <nav
      aria-label="Channels"
      data-print="hide"
      style={{ viewTransitionName: "select-bank" }}
      className="select-bank fixed inset-x-0 bottom-0 z-40"
    >
      <ul className="mx-auto grid h-full max-w-[64rem] grid-cols-5 items-stretch gap-1.5 px-3 md:grid-cols-8 md:gap-2 md:px-6">
        {channels.map((item, i) => {
          const active = item.href === current;
          return (
            <li key={item.href} className={cn(i > 4 && "max-md:hidden")}>
              <Link
                href={item.href}
                data-channel={i < 5 ? i : undefined}
                aria-current={active ? "page" : undefined}
                className="select-key"
              >
                <span
                  aria-hidden
                  data-on={active ? "" : undefined}
                  className="led"
                />
                <span className="flex items-baseline gap-1.5">
                  <span aria-hidden className="text-ink-3 max-lg:hidden">
                    {item.ch}
                  </span>
                  <span className="md:hidden">{item.short}</span>
                  <span className="max-md:hidden">{item.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The header's channel display: the channel you are on, as the LCD shows it. */
export function ChannelDisplay({ className }: { className?: string }) {
  const current = channelFor(usePublicPathname());
  return (
    <p
      aria-hidden
      className={cn(
        "glass flex items-baseline gap-3 px-3 py-1.5 font-display text-[0.8125rem] leading-none tracking-[0.12em] text-lcd-ink uppercase",
        className
      )}
    >
      <span className="text-lcd-ink-2">Ch</span>
      <span className="matrix tracking-[0.1em]">{current?.ch ?? "--"}</span>
      <span>{current?.label ?? "No signal"}</span>
    </p>
  );
}
