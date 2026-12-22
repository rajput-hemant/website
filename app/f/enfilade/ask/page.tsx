import type { Metadata } from "next";
import { Composer } from "@/flavors/enfilade/components/ask/composer";
import { Feed } from "@/flavors/enfilade/components/ask/feed";
import { ModerationStrip } from "@/flavors/enfilade/components/ask/moderation-strip";
import { Pagination } from "@/flavors/enfilade/components/ask/pagination";
import { PendingThreads } from "@/flavors/enfilade/components/ask/pending";
import { Page } from "@/flavors/enfilade/components/site/page";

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
 * The visitor book, lying open on its lectern by the door: the left page
 * is where you write (how the book works, then the pen), the right page
 * holds the latest entries, each answered beneath in the curator's hand.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <p className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(2rem,1rem+3vw,4.5rem)] smallcaps">
          By the door <span aria-hidden>·</span> the visitor book, open at
          today&rsquo;s page
        </p>
        <div className="book mx-auto mt-6 grid w-[calc(100%-2*var(--spacing-gutter))] max-w-[96rem] lg:grid-cols-2">
          <section
            id="start"
            aria-labelledby="ask-heading"
            className="book-page grid scroll-mt-8 content-start gap-8 p-[clamp(1.25rem,0.6rem+3vw,4rem)]"
          >
            <div>
              <h1 id="ask-heading" className="-ml-[0.03em] text-display">
                Ask
              </h1>
              <p className="mt-5 max-w-[36ch] text-lead text-soft">
                Curious about a work, how I work, or anything else? Write in the
                book, or answer someone already in it.
              </p>
            </div>
            <ol
              aria-label="How the visitor book works"
              className="grid gap-2 border-y border-line py-4 text-sm leading-snug text-soft"
            >
              <li>
                <span className="numeral-italic text-patina">i.</span> Every
                note is read by hand before it appears.
              </li>
              <li>
                <span className="numeral-italic text-patina">ii.</span> I answer
                myself, under the same entry.
              </li>
              <li>
                <span className="numeral-italic text-patina">iii.</span> Once
                approved, an entry and its replies are public.
              </li>
            </ol>
            <Composer
              ownerName={site.name}
              label="Sign the book"
              placeholder="Write in the book…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
            />
            <ModerationStrip />
            <p aria-hidden className="book-folio">
              i
            </p>
          </section>
          <section
            aria-labelledby="entries-heading"
            className="book-page p-[clamp(1.25rem,0.6rem+3vw,4rem)]"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line-strong pb-4">
              <h2 id="entries-heading" className="text-h3">
                The latest entries
              </h2>
              <p className="smallcaps">
                {total === 0 ? "No entries yet" : `${total} in the book`}
                <span aria-hidden> · </span>
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-patina underline-offset-[0.2em]"
                >
                  RSS
                </a>
              </p>
            </div>
            <div className="mt-6">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-8" />
            </div>
            <p aria-hidden className="book-folio">
              ii
            </p>
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
