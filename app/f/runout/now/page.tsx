import type { Metadata } from "next";
import { Disc } from "@/flavors/runout/components/discography/disc";
import { JukeboxSelect } from "@/flavors/runout/components/jukebox/jukebox-select";
import { Page } from "@/flavors/runout/components/site/page";
import { linkClass } from "@/flavors/runout/components/ui/link-class";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** A strip's button code: A1, A2, B1, ... */
const code = (i: number) =>
  `${ROWS[Math.floor(i / 2) % ROWS.length] ?? "A"}${(i % 2) + 1}`;

/** The magazine's slots: the selection and room for more, in fours. */
const capacity = (items: number) => Math.max(8, Math.ceil((items + 2) / 4) * 4);

/**
 * Now playing, as a jukebox: what is on now is the selection, one title
 * strip each with its button code, and pressing a code takes that 45
 * from the magazine, drops it on the deck and brings the arm over; below the glass, the play log, every dated
 * entry by year, as the machine's ledger.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <section aria-labelledby="now-heading" className="jukebox">
          <div className="jukebox-crown">
            <p className="mono">
              Selection updated{" "}
              <time dateTime={now.updatedAt}>{formatDate(now.updatedAt)}</time>
            </p>
            <h1 id="now-heading" className="text-title">
              Now playing
            </h1>
            <p className="max-w-[40ch] text-soft">{page.description}</p>
            {/*
             * The mechanism behind the glass: the selection stands in the
             * magazine as 45s seen edge on, one a strip, its code under it,
             * among the magazine's empty slots; the deck beside it is an
             * empty turntable (a ribbed mat, a spindle, the arm parked on
             * its rest) until a code is pressed. A code under a record
             * plays it too, by pointer (the strips' buttons are the
             * keyboard's way in).
             */}
            <div aria-hidden className="jukebox-mech" data-print="hide">
              <div className="mech-magazine">
                {Array.from({ length: capacity(now.items.length) }, (_, i) => {
                  const item = now.items[i];
                  return item ? (
                    <span key={item.text} className="mech-slot" data-slot={i}>
                      <span className="mech-edge" />
                      <span className="mech-code mono">{code(i)}</span>
                    </span>
                  ) : (
                    <span key={`empty-${i}`} className="mech-slot" data-empty>
                      <span className="mech-groove" />
                      <span className="mech-code mono">{code(i)}</span>
                    </span>
                  );
                })}
              </div>
              <div className="mech-deck">
                <span className="mech-platter" />
                <div className="jukebox-45">
                  <Disc
                    id="now"
                    from={0}
                    to={Math.max(0, now.items.length - 1)}
                    current
                    className="size-full"
                  />
                </div>
                <span className="mech-spindle" />
                <span className="mech-rest" />
                <span className="mech-pivot" />
                <span className="mech-arm" />
              </div>
            </div>
            <p
              data-display
              aria-live="polite"
              className="jukebox-display mono"
              data-print="hide"
            >
              Press a code to play a selection
            </p>
          </div>
          <ol className="strips">
            {now.items.map((item, i) => (
              <li key={item.text} className="strip">
                <button
                  type="button"
                  className="strip-code"
                  data-cue={code(i)}
                  aria-pressed="false"
                  aria-label={`Play ${code(i)}`}
                >
                  {code(i)}
                </button>
                <p className="strip-title">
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
          <JukeboxSelect />
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="ledger scroll-mt-8"
        >
          <div className="ledger-head">
            <h2 id="log-heading" className="text-h2">
              Play log
            </h2>
            <p className="mono">
              {changelog.length} {changelog.length === 1 ? "entry" : "entries"}
            </p>
            <nav aria-label="Years in the log" className="ledger-years">
              {years.map((year) => (
                <a key={year.year} href={`#log-${year.year}`} className="mono">
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="ledger-year"
            >
              <h3 id={`log-${year.year}`} className="ledger-year-title">
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li key={entry.id} className="ledger-row">
                    <time dateTime={entry.date} className="mono">
                      {formatShortDate(entry.date)}
                    </time>
                    <p>
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="mono">
                      {updateCategoryLabels[entry.category]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </section>
      </div>
    </Page>
  );
}
