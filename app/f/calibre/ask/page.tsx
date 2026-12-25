import type { Metadata } from "next";
import { Caseback } from "@/flavors/calibre/components/ask/caseback";
import { Composer } from "@/flavors/calibre/components/ask/composer";
import { Feed } from "@/flavors/calibre/components/ask/feed";
import { ModerationStrip } from "@/flavors/calibre/components/ask/moderation-strip";
import { Pagination } from "@/flavors/calibre/components/ask/pagination";
import { PendingThreads } from "@/flavors/calibre/components/ask/pending";
import { Page } from "@/flavors/calibre/components/site/page";
import { PageHead } from "@/flavors/calibre/components/site/page-head";
import { Container } from "@/flavors/calibre/components/ui/container";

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

/** The engraving request book: every question on its own card, the answer engraved beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <Container className="pt-10 md:pt-16">
          <PageHead
            kicker="Engraving requests"
            title="Ask"
            lede="Curious about something I built, how I work, or anything else? Write a request in the book, or answer one already there."
            meta={[
              { label: "Requests", value: String(total) },
              {
                label: "Feed",
                value: (
                  <a
                    href="/ask/feed.xml"
                    className="underline decoration-steel underline-offset-[0.2em]"
                  >
                    RSS
                  </a>
                ),
              },
            ]}
          />
        </Container>

        <Container
          as="section"
          id="start"
          aria-label="Ask a question"
          className="mt-12 scroll-mt-20"
        >
          {/*
           * The book beside the caseback it is cut into: the composer and
           * how the book works on the left, the caseback on the right from
           * the first screen, so the two read as one object.
           */}
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12 lg:items-start">
            <div className="grid gap-8 lg:col-span-7">
              <Composer
                handle={site.handle}
                label="Ask a question"
                placeholder="Write your request…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
              <aside
                aria-labelledby="how-heading"
                className="border-t border-line-strong pt-4"
              >
                <h2 id="how-heading" className="spec">
                  How the book works
                </h2>
                <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                  <li>1. Every note is read by hand before it appears.</li>
                  <li>2. I answer myself, under the same request.</li>
                  <li>
                    3. Once approved, a question and its replies are public.
                  </li>
                </ol>
              </aside>
            </div>
            <div className="mx-auto w-full max-w-[30rem] lg:col-span-5">
              <Caseback threads={items} total={total} />
            </div>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="requests-heading"
          className="mt-section"
        >
          <div>
            <div>
              <p className="spec">In the book</p>
              <h2
                id="requests-heading"
                className="mt-3 font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
              >
                Engraved on the{" "}
                <em className="font-display-italic">caseback</em>
              </h2>
              <p className="mt-5 max-w-[44ch] text-lead text-soft">
                {total > 0
                  ? "The newest questions are cut round the back of the case above, newest outermost. Each line opens its thread; every one is in full below."
                  : "Nothing is cut yet. The first question asked goes round the caseback's outer ring: write it in the book above."}
              </p>
            </div>
          </div>
          <div className="mt-12">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            {items.length > 0 ? (
              <Feed threads={items} startNumber={total} />
            ) : null}
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
