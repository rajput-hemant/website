"use client";

import * as React from "react";
import Link from "next/link";
import { cards } from "@/flavors/jacquard/content";
import { cardIndexFor, holes } from "@/flavors/jacquard/lib/cards";
import { cssVars } from "@/flavors/jacquard/lib/css-vars";
import { cn } from "@/flavors/jacquard/lib/utils";

import { pad2 } from "@/lib/pad2";
import { usePublicPathname } from "@/lib/public-pathname";

function Holes({ n }: { n: number }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 64 8"
      className="block h-2 w-full overflow-visible"
    >
      {holes(n).map((on, i) => (
        <rect
          key={i}
          x={5 + i * 15}
          y="1.5"
          width="9"
          height="5"
          rx="1.2"
          className={cn("hole", on ? "punched" : "blank")}
        />
      ))}
    </svg>
  );
}

/**
 * The navigation as the loom's card chain (docs/flavors/jacquard.md): one
 * punched card per page, laced together, each punched with its number in
 * binary. On wide screens the chain hangs down the left edge and advances
 * on navigation, so the current card sits at the reading cylinder, raised;
 * the cards either side bend away round it in 3D. On phones it runs across
 * under the header and scrolls sideways. It is the site's Primary nav:
 * real links, every page, in order.
 */
export function CardChain() {
  const pathname = usePublicPathname();
  const at = cardIndexFor(pathname);
  const list = React.useRef<HTMLOListElement>(null);

  // On a phone, bring the current card into the strip's view without
  // scrolling the page.
  React.useEffect(() => {
    const el = list.current;
    const card = el?.querySelector<HTMLElement>("[aria-current=page]");
    if (!el || !card || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
  }, [at]);

  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      style={{ viewTransitionName: "card-chain" }}
      className="card-chain relative z-10 border-b border-rule lg:fixed lg:top-16 lg:bottom-0 lg:left-0 lg:w-rail lg:border-r lg:border-b-0"
    >
      <p className="sr-only lg:not-sr-only lg:absolute lg:top-4 lg:left-3 lg:label lg:text-[0.5625rem]">
        Card chain
      </p>
      <ol
        ref={list}
        style={cssVars({ "--at": Math.max(0, at), "--n": cards.length })}
        className="chain relative flex snap-x snap-mandatory [scrollbar-width:none] gap-1.5 overflow-x-auto px-gutter py-2 lg:absolute lg:inset-x-0 lg:top-1/2 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-2.5 lg:py-0"
      >
        {cards.map((card, i) => {
          const current = i === at;
          return (
            <li
              key={card.href}
              style={cssVars({ "--i": i, "--d": i - Math.max(0, at) })}
              className="card-slot shrink-0 snap-center"
            >
              <Link
                href={card.href}
                aria-current={current ? "page" : undefined}
                className="punch-card group grid h-12 w-[5.75rem] content-center gap-1 rounded-[2px] border border-rule-strong bg-panel px-1.5 text-left lg:h-[3.25rem] lg:w-full"
              >
                <span className="flex items-baseline justify-between font-mono text-[0.5625rem] leading-none tracking-[0.08em] text-ink-faint uppercase">
                  <span>{pad2(card.n)}</span>
                  <span className="hidden lg:inline">{card.key}</span>
                </span>
                <Holes n={card.n} />
                <span className="truncate font-mono text-[0.625rem] leading-none font-medium tracking-[0.06em] text-ink-soft uppercase transition-colors duration-(--duration-ui) ease-out group-aria-[current=page]:text-ink lg:tracking-[0.01em] fine:group-hover:text-ink">
                  {card.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {/* The reading cylinder the current card is pressed against. */}
      <span
        aria-hidden
        className="cylinder pointer-events-none absolute top-1/2 right-0 hidden h-[3.25rem] w-1.5 -translate-y-1/2 rounded-l-full lg:block"
      />
    </nav>
  );
}
