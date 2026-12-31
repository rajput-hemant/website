import type { Metadata } from "next";
import { Composer } from "@/flavors/broadside/components/ask/composer";
import { Feed } from "@/flavors/broadside/components/ask/feed";
import { LetterRun } from "@/flavors/broadside/components/ask/letter-run";
import { ModerationStrip } from "@/flavors/broadside/components/ask/moderation-strip";
import { Pagination } from "@/flavors/broadside/components/ask/pagination";
import { PendingThreads } from "@/flavors/broadside/components/ask/pending";
import { Page } from "@/flavors/broadside/components/site/page";
import { pages } from "@/flavors/broadside/content";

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
 * Sheet 06, the letters page: write in on the slip, and every letter that
 * has been read is printed below with its reply.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);
  const sheet = pages.find((page) => page.href === "/ask")?.n ?? "06";

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
          <header className="grid gap-x-10 gap-y-4 border-b-[6px] border-double border-ink pb-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
            <h1 className="text-[clamp(4.5rem,1rem+12vw,13rem)] leading-[0.8] [font-stretch:140%]">
              Ask
            </h1>
            <div className="lg:pb-3">
              <p className="meta text-ink">
                Sheet {sheet} · Letters to the page · {total}{" "}
                {total === 1 ? "letter" : "letters"} ·{" "}
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-signal-ink underline-offset-[0.2em]"
                >
                  RSS
                </a>
              </p>
              <p className="mt-3 max-w-[52ch] serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-snug text-soft">
                Curious about something I built, how I work, or anything else?
                Write a question in the book, or answer one already there.
              </p>
            </div>
          </header>

          <section
            id="start"
            aria-label="Ask a question"
            className="mt-10 scroll-mt-8"
          >
            <div data-print="hide" className="letter-slip max-w-4xl">
              <Composer
                handle={site.handle}
                label="Ask a question"
                placeholder="Write your request…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
                note={false}
              />
            </div>
            <ModerationStrip className="mt-8" />
            <LetterRun items={items} total={total} sheet={sheet} />
          </section>

          <section
            id="letters"
            aria-labelledby="requests-heading"
            // With no letters there is only the invitation: not for paper.
            data-print={total === 0 ? "hide" : undefined}
            className="mt-[clamp(3rem,2rem+4vw,6rem)] scroll-mt-8"
          >
            <h2
              id="requests-heading"
              className="flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-ink pb-3 text-h3"
            >
              Latest letters
              {total > 0 ? (
                <span className="meta">{total} in the book</span>
              ) : null}
            </h2>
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
