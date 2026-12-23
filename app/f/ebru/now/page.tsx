import type { Metadata } from "next";
import {
  TestDish,
  type DishDrop,
} from "@/flavors/ebru/components/dish/test-dish";
import { Page } from "@/flavors/ebru/components/site/page";
import { linkClass } from "@/flavors/ebru/components/ui/link-class";
import { pad2 } from "@/flavors/ebru/lib/collection";
import { PIGMENTS } from "@/flavors/ebru/lib/marbling/pigments";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

/** The board's inks: suminagashi's, ink and clear size by turns. */
const SUMI = [PIGMENTS.black, PIGMENTS.indigo, PIGMENTS.bole];
const CLEAR = "#e7e0d0";

/** The board's own units: a wide dish of size, a third as deep as wide. */
const BOARD_W = 1200;
/** How far the outermost sets float from the dish's ends. */
const EDGE = 60;
const BOARD_H = 400;

/**
 * The board as the bench leaves it: floated rings, one set for each thing
 * in hand and a few more, along the dish; ink and clear size by turns at
 * each, so the rings stand apart as suminagashi's do. They float high and
 * low by turns, leaving clear size between for the reader's own drops.
 */
function boardDrops(items: number): DishDrop[] {
  const sets = Math.max(7, items * 2 + 1);
  const drops: DishDrop[] = [];
  for (let k = 0; k < sets; k++) {
    // Kept a ring's width in from the walls, so no set is cut by the dish.
    const inner = BOARD_W - 2 * EDGE;
    const x = EDGE + (inner / sets) * (k + 0.5) + (k % 2 ? 22 : -22);
    const y = BOARD_H * (k % 2 ? 0.64 : 0.36);
    for (let ring = 0; ring < 12; ring++) {
      const ink = SUMI[(k + (ring >> 1)) % SUMI.length] ?? PIGMENTS.black;
      drops.push({
        x,
        y,
        r: ring % 2 ? 13 : 18,
        hex: ring % 2 ? CLEAR : ink.hex,
      });
    }
  }
  return drops;
}

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Now as the bench: a marbled board of size the width of the bench, and
 * what is in hand a row of tickets pinned along its lower edge, and the log is the bench book, a ledger kept by year with
 * its years as thumb tabs down the margin.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <header className="grid gap-x-12 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="label">On the bench</p>
            <h1 className="mt-4 text-title">{page.title}</h1>
            <p className="mt-4 max-w-[44ch] text-soft">{page.description}</p>
          </div>
          <p className="label md:text-right">
            Updated{" "}
            <time dateTime={now.updatedAt}>{formatDate(now.updatedAt)}</time>
          </p>
        </header>

        <section aria-labelledby="hand-heading" className="eb-bench mt-12">
          <h2 id="hand-heading" className="sr-only">
            In hand
          </h2>
          <ol className="eb-bench-tickets">
            {now.items.map((item, i) => (
              <li key={item.text} className="eb-bench-ticket">
                <span className="eb-ticket-no">In hand, {pad2(i + 1)}</span>
                <p className="mt-1.5 text-lead leading-snug">
                  {item.link ? (
                    <a {...hrefProps(item.link)} className={linkClass}>
                      {item.text}
                    </a>
                  ) : (
                    item.text
                  )}
                </p>
              </li>
            ))}
          </ol>
          <TestDish
            w={BOARD_W}
            h={BOARD_H}
            shape="board"
            drops={boardDrops(now.items.length)}
            pots={SUMI}
            label="The board"
            className="eb-bench-board"
          />
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="eb-ledger mt-section scroll-mt-8"
        >
          <div className="eb-ledger-margin">
            <h2 id="log-heading" className="text-h2">
              The bench book
            </h2>
            <p className="mt-2 text-sm text-soft">
              {changelog.length} dated entries, newest first.
            </p>
            <nav aria-label="Years" className="eb-tabs mt-6">
              {years.map((year) => (
                <a key={year.year} href={`#log-${year.year}`}>
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          <div data-scene-section className="min-w-0">
            {years.map((year) => (
              <section
                key={year.year}
                aria-labelledby={`log-${year.year}`}
                className="eb-ledger-year"
              >
                <h3 id={`log-${year.year}`} className="eb-ledger-year-head">
                  {year.year}
                </h3>
                <ol>
                  {year.entries.map((entry) => (
                    <li key={entry.id} className="eb-ledger-row">
                      <time dateTime={entry.date} className="figures">
                        {formatShortDate(entry.date)}
                      </time>
                      <p className="leading-snug">
                        {entry.link ? (
                          <a {...hrefProps(entry.link)} className={linkClass}>
                            {entry.text}
                          </a>
                        ) : (
                          entry.text
                        )}
                      </p>
                      <span className="label">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
