import type { Metadata } from "next";
import { Composer } from "@/flavors/raking/components/ask/composer";
import { Feed } from "@/flavors/raking/components/ask/feed";
import { ModerationStrip } from "@/flavors/raking/components/ask/moderation-strip";
import { Pagination } from "@/flavors/raking/components/ask/pagination";
import { PendingThreads } from "@/flavors/raking/components/ask/pending";
import { Page } from "@/flavors/raking/components/site/page";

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

/** Correspondence: every letter in the order it arrived, each answer set beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <header className="rl-room-head">
          <div className="min-w-0">
            <p className="label">
              Correspondence ·{" "}
              <a
                href="/ask/feed.xml"
                className="underline decoration-accent underline-offset-[0.2em]"
              >
                RSS
              </a>
            </p>
            <h1 className="mt-6 text-title">Ask</h1>
          </div>
          <p className="max-w-[38ch] text-lead text-soft">
            Curious about something I built, how I work, or anything else? Write
            a letter, or answer one already here.
          </p>
        </header>

        <section
          id="start"
          data-print="hide"
          aria-label="Ask a question"
          className="rl-desk mt-12 scroll-mt-8"
        >
          <div className="rl-letter">
            <Composer
              handle={site.name}
              label="Ask a question"
              placeholder="Write your letter…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
            />
          </div>
          <aside aria-labelledby="how-heading" className="rl-desk-note">
            <h2 id="how-heading" className="label">
              How it works
            </h2>
            <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
              <li>1. Every note is read by hand before it appears.</li>
              <li>2. I answer myself, under the same letter.</li>
              <li>3. Once approved, a question and its replies are public.</li>
            </ol>
          </aside>
          <ModerationStrip className="rl-desk-wide" />
        </section>

        <section
          aria-labelledby="requests-heading"
          className="mt-section px-gutter"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-4">
            <h2 id="requests-heading" className="text-h2">
              Letters received
            </h2>
            {total > 0 ? (
              <p className="label figures">{total} letters</p>
            ) : null}
          </div>
          <div className="mt-8">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </section>
      </OwnerProvider>
    </Page>
  );
}
