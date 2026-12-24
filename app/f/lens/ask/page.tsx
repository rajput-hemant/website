import type { Metadata } from "next";
import { Composer } from "@/flavors/lens/components/ask/composer";
import { Feed } from "@/flavors/lens/components/ask/feed";
import { ModerationStrip } from "@/flavors/lens/components/ask/moderation-strip";
import { NotePath } from "@/flavors/lens/components/ask/note-path";
import { Pagination } from "@/flavors/lens/components/ask/pagination";
import { PendingThreads } from "@/flavors/lens/components/ask/pending";
import { Page } from "@/flavors/lens/components/site/page";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import { tallyNotes } from "@/flavors/lens/lib/note-path";

import { askFieldLimits } from "@/lib/ask/fields";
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
 * The correspondence: an observation slip to write on, the path of a note
 * drawn as an optical bench (source, filter, lens, screen) that a reader
 * can carry a note along, then every question in the open, each under its
 * number, and the filter wheel to earlier pages.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <header className="mx-auto max-w-[100rem] px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)]">
          <p className="micro">
            <span className="text-ink">Plate 06</span> · Correspondence ·{" "}
            {total} {total === 1 ? "question" : "questions"} ·{" "}
            <a href="/ask/feed.xml" className={linkClass}>
              RSS
            </a>
          </p>
          <h1 className="mt-5 -ml-[0.05em] text-title">Ask</h1>
          <p className="mt-5 max-w-[46ch] text-lead text-soft">
            Curious about something I built, how I work, or anything else? Ask
            in the open, or answer a question already here.
          </p>
        </header>

        <section
          id="start"
          aria-label="Ask a question"
          className="mx-auto mt-12 grid max-w-[100rem] scroll-mt-8 gap-y-10 px-gutter"
        >
          <div className="slip lg:max-w-[62rem]">
            <Composer
              author={site.name}
              label="Ask a question"
              placeholder="Write your question…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
            />
          </div>
          <ModerationStrip />
        </section>

        <div className="mx-auto mt-[clamp(3rem,2rem+3vw,5rem)] max-w-[100rem] px-gutter">
          <NotePath
            tally={tallyNotes(items, total)}
            publishedSlugs={items.map((item) => item.slug)}
            limits={askFieldLimits.body}
          />
        </div>

        <section
          aria-labelledby="questions-heading"
          className="mx-auto mt-section max-w-[100rem] px-gutter"
        >
          {/* With nothing in the open, the heading and the empty card stay off paper. */}
          <div
            data-print={total === 0 ? "hide" : undefined}
            className="flex flex-wrap items-baseline justify-between gap-4 pb-6"
          >
            <h2 id="questions-heading" className="text-h2">
              In the <em>open</em>
            </h2>
            {total > 0 ? <p className="micro">Latest activity first</p> : null}
          </div>
          <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
          <Feed threads={items} startNumber={total} />
          <Pagination page={1} pageCount={pageCount} className="mt-10" />
        </section>
      </OwnerProvider>
    </Page>
  );
}
