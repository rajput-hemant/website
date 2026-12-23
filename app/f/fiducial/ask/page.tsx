import type { Metadata } from "next";
import { AskHead } from "@/flavors/fiducial/components/ask/ask-head";
import { Composer } from "@/flavors/fiducial/components/ask/composer";
import { Feed } from "@/flavors/fiducial/components/ask/feed";
import { ModerationStrip } from "@/flavors/fiducial/components/ask/moderation-strip";
import { Pagination } from "@/flavors/fiducial/components/ask/pagination";
import { PendingThreads } from "@/flavors/fiducial/components/ask/pending";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";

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

  return (
    <Page>
      <OwnerProvider>
        <AskHead
          part="Correspondence"
          number={`${total} on the board`}
          title="Ask"
          lede={
            <p>
              Curious about something I built, how I work, or anything else?
              Write a query slip, or answer one already on the board.
            </p>
          }
          aside={
            <dl className="fd-window-figures">
              <div>
                <dt>Slips</dt>
                <dd>{total}</dd>
              </div>
              <div>
                <dt>Feed</dt>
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
          }
        />
        <Container
          as="section"
          id="start"
          aria-label="Ask a question"
          className="mt-10 scroll-mt-8"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="fd-slip lg:col-span-8">
              <p aria-hidden className="fd-slip-edge">
                <span>Query slip</span>
                <span>No. {total + 1}</span>
              </p>
              <Composer
                handle={site.handle}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </div>
            <aside
              aria-labelledby="how-heading"
              className="fd-slip-rules lg:col-span-4"
            >
              <h2 id="how-heading" className="label">
                How it works
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, under the same letter.</li>
                <li>
                  3. Once approved, a question and its replies are public.
                </li>
              </ol>
            </aside>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="requests-heading"
          className="mt-section"
        >
          <h2 id="requests-heading" className="fd-runs-title">
            <span className="label">
              Received{total > 0 ? `, ${total} slips` : ""}
            </span>
            On the board
          </h2>
          <div className="mt-8">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
