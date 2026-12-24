import type { Metadata } from "next";
import { Composer } from "@/flavors/almanac/components/ask/composer";
import { Feed } from "@/flavors/almanac/components/ask/feed";
import { letterLabel } from "@/flavors/almanac/components/ask/labels";
import { ModerationStrip } from "@/flavors/almanac/components/ask/moderation-strip";
import { MoonDial } from "@/flavors/almanac/components/ask/moon-dial";
import { Pagination } from "@/flavors/almanac/components/ask/pagination";
import { PendingThreads } from "@/flavors/almanac/components/ask/pending";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { roman } from "@/flavors/almanac/lib/almanac";
import { nightOf, type DialLetter } from "@/flavors/almanac/lib/moon-dial";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { getSiteIdentity } from "@/lib/data";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export function generateMetadata(): Promise<Metadata> {
  return askMetadata({
    title: "Ask",
    description:
      "Questions, comments and hellos, as open conversations. Every visitor message is read and approved before it appears.",
    path: "/ask",
    siteImage: false,
  });
}

/**
 * The correspondence as a writing desk: the letter you are writing on the
 * left, kept in view, and the register of letters received on the right,
 * newest first, folio by folio.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);
  // The dial opens on tonight and knows the nights this folio's letters came.
  const tonight = nightOf(new Date().getTime());
  const letters: DialLetter[] = items.flatMap((item, i) => {
    const at = Date.parse(item.submittedAt);
    return Number.isFinite(at)
      ? [{ slug: item.slug, label: letterLabel(total - i), night: nightOf(at) }]
      : [];
  });

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
          <RunningHead
            href="/ask"
            folio={pageCount > 1 ? `Folio I of ${roman(pageCount)}` : undefined}
          />
          <div className="mt-6 grid gap-x-14 gap-y-12 lg:grid-cols-12">
            <section
              id="start"
              aria-labelledby="desk-heading"
              className="min-w-0 scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5 lg:self-start"
            >
              {/* Sized to the column from lg up, so the word sets whole
                  there; the soft hyphen is for phones. */}
              <h1
                id="desk-heading"
                className="text-title lg:text-[length:min(var(--text-title),calc(5.6vw_-_0.5rem))]"
              >
                Corre&shy;spondence
              </h1>
              <p className="mt-4 max-w-[34ch] italic-serif text-lead text-soft">
                Curious about something I built, how I work, or anything else?
                Write a letter, or answer one already in the register.
              </p>
              <Composer
                handle={site.name}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
                className="mt-8"
              />
              <ol className="mt-6 grid gap-1 border-t border-line pt-3 text-[1rem] leading-snug text-soft">
                <li>
                  <span className="mono text-faint">i. </span>I answer myself,
                  under the same letter.
                </li>
                <li>
                  <span className="mono text-faint">ii. </span>Once approved, a
                  letter and its replies are public, with the feed.
                </li>
              </ol>
              <ModerationStrip className="mt-6" />
            </section>

            <section
              aria-labelledby="register-heading"
              className="min-w-0 lg:col-span-7"
            >
              <section
                aria-labelledby="moon-dial-heading"
                className="print-keep mb-12"
              >
                <h2 id="moon-dial-heading" className="rule-double caps">
                  The moon over the desk
                </h2>
                <MoonDial
                  tonight={tonight}
                  letters={letters}
                  className="mt-4"
                />
              </section>
              <div className="rule-double flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 id="register-heading" className="caps">
                  The register of letters received
                </h2>
                <p className="caps">
                  {total} {total === 1 ? "letter" : "letters"} ·{" "}
                  <a
                    href="/ask/feed.xml"
                    className="inline-flex min-h-11 items-center text-ink underline decoration-accent underline-offset-[0.2em]"
                  >
                    RSS
                  </a>
                </p>
              </div>
              <div className="mt-4">
                <PendingThreads
                  publishedSlugs={items.map((item) => item.slug)}
                />
                <Feed threads={items} startNumber={total} />
                <Pagination page={1} pageCount={pageCount} className="mt-10" />
              </div>
            </section>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
