import type { Metadata } from "next";
import { Composer } from "@/flavors/kiln/components/ask/composer";
import { Feed } from "@/flavors/kiln/components/ask/feed";
import { ModerationStrip } from "@/flavors/kiln/components/ask/moderation-strip";
import { Pagination } from "@/flavors/kiln/components/ask/pagination";
import { PendingThreads } from "@/flavors/kiln/components/ask/pending";
import { Page } from "@/flavors/kiln/components/site/page";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";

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
 * The visitors' book by the studio door: open at a blank spread, the left
 * leaf saying how it works and the right taking your entry; the entries
 * already written run on below, newest first.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[84rem] px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)]">
          <section
            id="start"
            aria-labelledby="book-heading"
            className="book scroll-mt-8"
          >
            <div className="book-leaf book-left">
              <p className="label">
                Kiln Book <span aria-hidden>·</span> by the studio door
              </p>
              <h1 id="book-heading" className="mt-3 text-title">
                The visitors&apos; <em>book</em>
              </h1>
              <p className="mt-4 max-w-[36ch] text-soft">
                Curious about a piece, how it was made, or anything else? Write
                it in the book, or answer an entry already here.
              </p>
              <ol className="mt-6 grid gap-2 text-sm leading-snug">
                <li className="grid grid-cols-[1.5rem_1fr]">
                  <span className="hand text-faint">i.</span>
                  Every entry is read by hand before it appears.
                </li>
                <li className="grid grid-cols-[1.5rem_1fr]">
                  <span className="hand text-faint">ii.</span>
                  {site.firstName} answers under the same entry.
                </li>
                <li className="grid grid-cols-[1.5rem_1fr]">
                  <span className="hand text-faint">iii.</span>
                  Once approved, an entry and its replies are public.
                </li>
              </ol>
              <p className="mt-6 flex flex-wrap gap-x-6 text-sm">
                <span className="label">
                  {total} {total === 1 ? "entry" : "entries"}
                </span>
                <a href="/ask/feed.xml" className={linkClass}>
                  The book as RSS
                </a>
              </p>
            </div>
            <div className="book-leaf book-right">
              <Composer
                handle={site.name}
                label="Write in the book"
                placeholder="Write your entry…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </div>
          </section>
          <ModerationStrip className="mt-8" />
        </div>

        <section
          aria-labelledby="entries-heading"
          className="mx-auto mt-section grid w-full max-w-[84rem] gap-x-12 gap-y-6 px-gutter lg:grid-cols-[13rem_minmax(0,1fr)]"
        >
          <div className="lg:sticky lg:top-6 lg:self-start">
            <h2 id="entries-heading" className="text-h2">
              Entries, <em>newest first</em>
            </h2>
            {pageCount > 1 ? (
              <p className="mt-2 text-sm text-soft">Leaf 1 of {pageCount}.</p>
            ) : null}
          </div>
          <div className="min-w-0">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </section>
      </OwnerProvider>
    </Page>
  );
}
