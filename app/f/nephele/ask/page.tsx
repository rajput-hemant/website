import type { Metadata } from "next";
import { Composer } from "@/flavors/nephele/components/ask/composer";
import { Feed } from "@/flavors/nephele/components/ask/feed";
import { ModerationStrip } from "@/flavors/nephele/components/ask/moderation-strip";
import { Pagination } from "@/flavors/nephele/components/ask/pagination";
import { PendingThreads } from "@/flavors/nephele/components/ask/pending";
import { PilotBalloon } from "@/flavors/nephele/components/pibal/pilot-balloon";
import { Page } from "@/flavors/nephele/components/site/page";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { getChangelog, getSiteIdentity } from "@/lib/data";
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

/** Correspondence: every letter in the order it arrived, each answer set beneath it. */
export default async function AskPage() {
  const [site, { items, total, pageCount }, log] = await Promise.all([
    getSiteIdentity(),
    loadAskList(1),
    getChangelog(),
  ]);

  return (
    <Page>
      <OwnerProvider>
        <div className="nf-post">
          <header className="nf-post-head">
            <div>
              <p className="label">Correspondence</p>
              <h1 className="mt-5 text-title">Ask</h1>
              <p className="mt-5 max-w-[40ch] text-lead text-soft">
                Curious about something I built, how I work, or anything else?
                Send in an observation, or answer one already here.
              </p>
            </div>
            <dl className="nf-log-particulars">
              <div>
                <dt className="label">Letters kept</dt>
                <dd className="figures">{total}</dd>
              </div>
              <div>
                <dt className="label">By feed</dt>
                <dd>
                  <a
                    href="/ask/feed.xml"
                    className="underline decoration-accent underline-offset-[0.2em]"
                  >
                    RSS
                  </a>
                </dd>
              </div>
            </dl>
          </header>

          {/*
            The letter and the letters on the left, the plotting board in
            its own column on the right (held in view on a tall screen), so
            the two columns end together whether the book is empty or long.
            On a narrow screen: the letter, the board, then the letters.
          */}
          <div className="nf-post-form">
            <section
              id="start"
              aria-label="Ask a question"
              className="nf-post-write scroll-mt-8"
            >
              <div className="nf-post-card" data-print="hide">
                <p className="nf-post-to label">
                  To the observer, at the station
                </p>
                <Composer
                  handle={site.handle}
                  label="Ask a question"
                  placeholder="Write your letter…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                />
                <ModerationStrip className="mt-6" />
              </div>
              <aside
                aria-labelledby="how-heading"
                className="nf-post-how mt-10"
              >
                <h2 id="how-heading" className="label">
                  How letters are kept
                </h2>
                <ol>
                  <li>Every note is read by hand before it appears.</li>
                  <li>I answer myself, under the same letter.</li>
                  <li>Once approved, a question and its replies are public.</li>
                </ol>
              </aside>
            </section>
            <div className="nf-post-side">
              <PilotBalloon letters={items} startNumber={total} log={log} />
            </div>

            {/* With no letter kept there is nothing here for paper. */}
            <section
              data-print={total === 0 ? "hide" : undefined}
              aria-labelledby="requests-heading"
              className="nf-log-section nf-post-letters"
            >
              <div className="nf-log-section-head">
                <h2 id="requests-heading" className="text-h2">
                  Letters received
                </h2>
                {total > 0 ? (
                  <p className="text-sm text-soft">
                    {total} {total === 1 ? "letter" : "letters"}, newest first
                  </p>
                ) : null}
              </div>
              <div className="mt-8">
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
