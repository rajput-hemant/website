import type { Metadata } from "next";
import { Composer } from "@/flavors/runout/components/ask/composer";
import { Feed } from "@/flavors/runout/components/ask/feed";
import { ModerationStrip } from "@/flavors/runout/components/ask/moderation-strip";
import { Pagination } from "@/flavors/runout/components/ask/pagination";
import { PendingThreads } from "@/flavors/runout/components/ask/pending";
import { Pigeonholes } from "@/flavors/runout/components/ask/pigeonholes";
import { Page } from "@/flavors/runout/components/site/page";
import { labelName } from "@/flavors/runout/lib/release";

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
 * Correspondence: the label's mail desk. On the left, the reply coupon you
 * fill in; on the right, the pigeonholes letters are sorted into (how
 * letters work), then the mailbag, each letter on its own sheet with its
 * answers under it.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
          <div className="mail-desk">
            <div className="mail-side">
              <p className="mono">
                <span className="text-ink">{labelName(site.initials)}</span> ·
                Mail desk
              </p>
              <h1 className="mt-4 text-h2">Correspondence</h1>
              <p className="mt-4 max-w-[36ch] text-soft">
                Curious about something I built, how I work, or anything else?
                Write to the label, or answer a letter already here.
              </p>

              <section
                id="start"
                aria-label="Ask a question"
                className="coupon scroll-mt-8"
              >
                <p aria-hidden className="coupon-cut mono">
                  ✂ Cut along the line
                </p>
                <Composer
                  handle={site.handle}
                  label="Ask a question"
                  placeholder="Write your letter…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                />
              </section>
              <ModerationStrip className="mt-6" />

              <p className="mt-6 mono">
                {total} {total === 1 ? "letter" : "letters"} ·{" "}
                <a href="/ask/feed.xml" className="text-accent">
                  RSS feed
                </a>
              </p>
            </div>

            <div className="grid min-w-0 content-start gap-[clamp(2.5rem,2rem+2vw,4rem)]">
              <Pigeonholes
                items={items}
                total={total}
                label={labelName(site.initials)}
              />
              <section aria-labelledby="bag-heading" className="min-w-0">
                <h2
                  id="bag-heading"
                  data-print={items.length === 0 ? "hide" : undefined}
                  className="mail-bag-head"
                >
                  <span>The mailbag</span>
                  <span className="mono">Latest letters first</span>
                </h2>
                <PendingThreads
                  publishedSlugs={items.map((item) => item.slug)}
                />
                <Feed threads={items} startNumber={total} />
                <Pagination page={1} pageCount={pageCount} className="mt-10" />
              </section>
            </div>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
