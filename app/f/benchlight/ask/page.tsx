import type { Metadata } from "next";
import { Composer } from "@/flavors/benchlight/components/ask/composer";
import { Feed } from "@/flavors/benchlight/components/ask/feed";
import { ModerationStrip } from "@/flavors/benchlight/components/ask/moderation-strip";
import { Pagination } from "@/flavors/benchlight/components/ask/pagination";
import { PendingThreads } from "@/flavors/benchlight/components/ask/pending";
import { TestPanel } from "@/flavors/benchlight/components/ask/test-panel";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { answered } from "@/flavors/benchlight/lib/panel";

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
 * The counter: write a question on the order pad and it goes on the
 * spike with the others, newest on top, each answer set beneath it.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <ShopHead
          sign="ask"
          line={[
            "The counter",
            `${total} ${total === 1 ? "letter" : "letters"} on the spike`,
            <a key="rss" href="/ask/feed.xml" className="bn-job-back">
              RSS
            </a>,
          ]}
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write a letter, or answer one already here."
        />

        <section
          id="start"
          aria-label="Ask a question"
          className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] w-full max-w-[96rem] scroll-mt-8 px-gutter"
        >
          <div className="bn-counter">
            <div className="bn-order-pad">
              <p aria-hidden className="bn-order-pad-head">
                <span>Order pad</span>
                <span>Write it, tear it off</span>
              </p>
              <Composer
                handle={site.name}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </div>
            <div className="grid gap-6">
              <aside aria-labelledby="how-heading" className="bn-counter-card">
                <h2 id="how-heading" className="bn-ticket-label">
                  How the counter works
                </h2>
                <ol className="mt-3 grid gap-2 text-sm leading-snug">
                  <li>1. Every note is read by hand before it appears.</li>
                  <li>2. I answer myself, under the same letter.</li>
                  <li>
                    3. Once approved, a question and its replies are public.
                  </li>
                </ol>
              </aside>
              <TestPanel answered={answered(items)} letters={items.length} />
            </div>
          </div>
          <ModerationStrip className="mt-8" />
        </section>

        <section
          aria-labelledby="requests-heading"
          className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
        >
          <h2 id="requests-heading" className="bn-spike-head">
            On the spike
            <span className="bn-spike-count">
              {total > 0 ? `${total} letters, newest on top` : "Nothing yet"}
            </span>
          </h2>
          <div className="bn-spike">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
          </div>
          <Pagination page={1} pageCount={pageCount} className="mt-10" />
        </section>
      </OwnerProvider>
    </Page>
  );
}
