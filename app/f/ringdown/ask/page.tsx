import type { Metadata } from "next";
import { Composer } from "@/flavors/ringdown/components/ask/composer";
import { DraftGauge } from "@/flavors/ringdown/components/ask/draft-gauge";
import { Feed } from "@/flavors/ringdown/components/ask/feed";
import { requestLabel } from "@/flavors/ringdown/components/ask/labels";
import {
  LetterBalance,
  type BalanceLetter,
} from "@/flavors/ringdown/components/ask/letter-balance";
import { LetterBook } from "@/flavors/ringdown/components/ask/letter-book";
import { ModerationStrip } from "@/flavors/ringdown/components/ask/moderation-strip";
import { Pagination } from "@/flavors/ringdown/components/ask/pagination";
import { PendingThreads } from "@/flavors/ringdown/components/ask/pending";
import { Page } from "@/flavors/ringdown/components/site/page";
import { letterWords } from "@/flavors/ringdown/lib/harmonograph/balance";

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

/** Correspondence: every letter in the order it arrived, each answer set beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);
  // The balance weighs this page's letters, numbered as the book numbers them.
  const weighed: BalanceLetter[] = items.map((item, i) => ({
    slug: item.slug,
    label: requestLabel(total - i),
    words: letterWords(
      item.body,
      item.replies.map((r) => r.body)
    ),
    answers: item.replies.length,
  }));

  return (
    <Page>
      <OwnerProvider>
        <LetterBook
          part="Part VII · Correspondence"
          title="Ask"
          spine={
            <>
              <p className="rd-letters-lede">
                Curious about something I built, how I work, or anything else?
                Write a letter, or answer one already here.
              </p>
              <dl className="rd-letters-facts">
                <div>
                  <dt className="label">Letters</dt>
                  <dd className="figures">{total}</dd>
                </div>
                <div>
                  <dt className="label">Feed</dt>
                  <dd>
                    <a href="/ask/feed.xml" className="rd-letters-link">
                      RSS
                    </a>
                  </dd>
                </div>
              </dl>
              <h2 className="mt-8 label">How the book is kept</h2>
              <ol className="rd-letters-rules">
                <li>Every note is read by hand before it appears.</li>
                <li>I answer myself, under the same letter.</li>
                <li>Once approved, a question and its replies are public.</li>
              </ol>
            </>
          }
          figure={
            <section
              aria-label="The letter balance"
              className="rd-letters-balance"
            >
              <LetterBalance letters={weighed} />
            </section>
          }
          card={
            <section
              id="start"
              data-print="hide"
              aria-label="Ask a question"
              className="rd-letters-compose scroll-mt-8"
            >
              <DraftGauge className="mb-4" />
              <Composer
                handle={site.handle}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
              <ModerationStrip className="mt-8" />
            </section>
          }
        >
          <section aria-labelledby="requests-heading" className="print:mt-0">
            <h2 id="requests-heading" className="rd-letters-h2">
              Letters received
              {total > 0 ? (
                <span className="ml-3 label">{total} in the book</span>
              ) : null}
            </h2>
            <div className="mt-8 print:mt-2">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-10" />
            </div>
          </section>
        </LetterBook>
      </OwnerProvider>
    </Page>
  );
}
