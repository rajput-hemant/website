import type { Metadata } from "next";
import { Composer } from "@/flavors/herbarium/components/ask/composer";
import { Feed } from "@/flavors/herbarium/components/ask/feed";
import { ModerationStrip } from "@/flavors/herbarium/components/ask/moderation-strip";
import { Pagination } from "@/flavors/herbarium/components/ask/pagination";
import { PendingThreads } from "@/flavors/herbarium/components/ask/pending";
import { Page } from "@/flavors/herbarium/components/site/page";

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
 * The writing slope: a letter to the herbarium written on a ruled sheet,
 * the rules of correspondence pinned beside it as a postal notice, and
 * below, the letters already filed in this box, the newest on top.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[84rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
            <section
              id="start"
              aria-labelledby="ask-heading"
              className="scroll-mt-8 lg:col-span-8"
            >
              <p className="label">
                Correspondence &middot; Herb. {site.initials}
              </p>
              <h1 id="ask-heading" className="mt-4 text-title">
                Letters to the <em>herbarium</em>
              </h1>
              <div className="letter-sheet mt-8">
                <p className="letter-sheet__salutation">Dear {site.name},</p>
                <Composer
                  handle={site.name}
                  label="Ask a question"
                  hideLabel
                  placeholder="Write your letter…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                />
              </div>
              <ModerationStrip className="mt-6" />
            </section>

            <aside
              aria-labelledby="how-heading"
              className="lg:col-span-4 lg:pt-24"
            >
              <div className="postal-notice">
                <p className="postal-notice__mark" aria-hidden>
                  <span>{total}</span>
                  <span>on file</span>
                </p>
                <h2 id="how-heading" className="label text-ink">
                  Notice to correspondents
                </h2>
                <ol className="mt-3 grid gap-2.5 text-sm leading-snug text-soft">
                  <li>
                    Every letter is read by hand before it is filed in public.
                  </li>
                  <li>
                    Answers are written by {site.name}, filed under the same
                    letter.
                  </li>
                  <li>Once filed, a letter and its replies are open to all.</li>
                </ol>
                <p className="mt-4 border-t border-line pt-3 text-sm">
                  New letters by{" "}
                  <a
                    href="/ask/feed.xml"
                    className="underline decoration-accent underline-offset-[0.2em]"
                  >
                    RSS
                  </a>
                </p>
              </div>
            </aside>
          </div>

          <section aria-labelledby="letters-heading" className="mt-section">
            <div className="box-end">
              <h2 id="letters-heading" className="box-end__label">
                <span className="label">
                  Box 1{pageCount > 1 ? ` of ${pageCount}` : ""}
                </span>
                <span className="text-h3">Letters on file</span>
              </h2>
              <p className="label">
                {total > 0
                  ? `${total} ${total === 1 ? "letter" : "letters"}, newest first`
                  : "Empty"}
              </p>
            </div>
            <div className="mt-8">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-10" />
            </div>
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
