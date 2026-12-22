import type { Metadata } from "next";
import { Composer } from "@/flavors/ebru/components/ask/composer";
import { Feed } from "@/flavors/ebru/components/ask/feed";
import { ModerationStrip } from "@/flavors/ebru/components/ask/moderation-strip";
import { Pagination } from "@/flavors/ebru/components/ask/pagination";
import { PendingThreads } from "@/flavors/ebru/components/ask/pending";
import { Endpaper } from "@/flavors/ebru/components/book/endpaper";
import { Page } from "@/flavors/ebru/components/site/page";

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
 * Ask as the marbler's correspondence: a sheet of letter paper with a
 * marbled head to write on, a postscript on how letters are answered,
 * and below it the letters received, each with its answer beneath.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
          <div className="eb-desk">
            <section
              id="start"
              aria-labelledby="ask-heading"
              className="eb-letter scroll-mt-8"
            >
              <Endpaper binding="ask" className="eb-letterhead" />
              <p className="label">Correspondence</p>
              <h1 id="ask-heading" className="mt-3 text-title">
                Ask
              </h1>
              <p className="mt-3 max-w-[44ch] text-lead text-soft">
                Curious about something I built, how I work, or anything else?
                Write a letter, or answer one already here.
              </p>
              <Composer
                handle={site.handle}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
                className="mt-8"
              />
              <ModerationStrip className="mt-6" />
            </section>
            <aside aria-labelledby="how-heading" className="eb-postscript">
              <h2 id="how-heading" className="caption text-h3 italic">
                P.S. How letters are answered
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, under the same letter.</li>
                <li>
                  3. Once approved, a question and its replies are public.
                </li>
              </ol>
              <p className="mt-4 label">
                {total} {total === 1 ? "letter" : "letters"} kept ·{" "}
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-accent underline-offset-[0.2em]"
                >
                  RSS
                </a>
              </p>
            </aside>
          </div>

          <section aria-labelledby="requests-heading" className="mt-section">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
              <h2 id="requests-heading" className="text-h2">
                Letters received
              </h2>
              {total > 0 ? (
                <p className="label">Newest first, {total} in all</p>
              ) : null}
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
