import type { Metadata } from "next";
import { Composer } from "@/flavors/maquette/components/ask/composer";
import { Feed } from "@/flavors/maquette/components/ask/feed";
import { ModerationStrip } from "@/flavors/maquette/components/ask/moderation-strip";
import { Pagination } from "@/flavors/maquette/components/ask/pagination";
import { PendingThreads } from "@/flavors/maquette/components/ask/pending";
import { AskTable } from "@/flavors/maquette/components/ask/table";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";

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

/** Comment cards pinned to the model: every question on its own card, the answer written under it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        {/*
         * One sheet: the card to write on and how the cards work on the
         * left, the review table beside them from the first screen (it
         * holds the board's pinned cards), so neither column runs empty.
         */}
        <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-7">
              <p className="caps">Room 06 · Comment cards</p>
              <h1 className="mt-3 -ml-[0.04em] text-display tracking-[-0.035em]">
                Ask
              </h1>
              <p className="mt-4 max-w-[44ch] font-display text-lead tracking-[-0.005em]">
                Curious about something I built, how I work, or anything else?
                Pin a comment card to the board, or answer one already there.
              </p>
              <p className="mt-4 flex flex-wrap gap-x-4 border-t border-line pt-3 num">
                <span>{total} cards pinned</span>
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-cut underline-offset-[0.2em]"
                >
                  RSS feed
                </a>
              </p>
              <section
                id="start"
                aria-label="Ask a question"
                className="mt-8 grid scroll-mt-8 gap-8"
              >
                <Composer
                  handle={site.handle}
                  label="Ask a question"
                  placeholder="Write on the card…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                />
                <aside
                  aria-labelledby="how-heading"
                  className="border-t border-line pt-4"
                >
                  <h2 id="how-heading" className="caps">
                    How the cards work
                  </h2>
                  <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                    <li>1. Every note is read by hand before it appears.</li>
                    <li>2. I answer myself, on the same card.</li>
                    <li>
                      3. Once approved, a question and its replies are public.
                    </li>
                  </ol>
                </aside>
                <ModerationStrip />
              </section>
            </div>
            <AskTable
              threads={items}
              startNumber={total}
              className="self-start lg:sticky lg:top-6 lg:col-span-5 lg:mt-6"
            />
          </div>
        </Container>

        <Container
          as="section"
          aria-labelledby="sleeves-heading"
          className="mt-section"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
            <div>
              <p className="caps">Pinned to the board</p>
              <h2
                id="sleeves-heading"
                className="mt-2 font-display text-h2 tracking-[-0.02em]"
              >
                Latest questions
              </h2>
            </div>
            {total > 0 ? <p className="num">{total} cards</p> : null}
          </div>
          <div className="mt-8 max-w-[60rem]">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
