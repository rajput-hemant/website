import type { Metadata } from "next";
import { Composer } from "@/flavors/device/components/ask/composer";
import { Feed } from "@/flavors/device/components/ask/feed";
import { ModerationStrip } from "@/flavors/device/components/ask/moderation-strip";
import { Pagination } from "@/flavors/device/components/ask/pagination";
import { PendingThreads } from "@/flavors/device/components/ask/pending";
import { Page } from "@/flavors/device/components/site/page";
import { pad2 } from "@/flavors/device/lib/product";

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

const STEPS = [
  "A person reads every ticket before it appears.",
  "I answer myself, on the same ticket.",
  "Once approved, a ticket and its replies are public.",
];

/**
 * The support desk: the ticket form held at the left while the log of
 * answered tickets scrolls beside it, under the desk's status panel.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto max-w-[96rem] px-gutter pt-6 lg:pt-8">
          <header className="grid gap-x-10 gap-y-6 border-b border-line-strong pb-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="flex items-center gap-3 label">
                <span className="figure text-ink">06</span> Support
              </p>
              <h1 className="mt-4 text-display leading-[0.9] tracking-[-0.05em] narrow">
                Ask
              </h1>
              <p className="mt-5 max-w-[46ch] text-lead text-soft">
                Curious about a program, a revision, or how the work gets made?
                File a ticket, or add to one already open.
              </p>
            </div>
            <dl className="glass grid grid-cols-3 gap-4 rounded-[12px] p-4 lg:col-span-5">
              <div className="grid gap-1.5">
                <dt className="font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
                  Desk
                </dt>
                <dd className="flex items-center gap-2 text-dot">
                  <span aria-hidden className="led" data-on="" />
                  Open
                </dd>
              </div>
              <div className="grid gap-1.5">
                <dt className="font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
                  Tickets
                </dt>
                <dd className="figure text-h3 leading-none text-dot">
                  {pad2(total)}
                </dd>
              </div>
              <div className="grid gap-1.5">
                <dt className="font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
                  Feed
                </dt>
                <dd>
                  <a
                    href="/ask/feed.xml"
                    className="inline-flex min-h-6 items-center text-dot underline decoration-dot/40 underline-offset-[0.2em] fine:hover:decoration-signal"
                  >
                    RSS
                  </a>
                </dd>
              </div>
            </dl>
          </header>

          <div className="mt-10 grid gap-x-10 gap-y-12 pb-section lg:grid-cols-12">
            <section
              id="start"
              data-print="hide"
              aria-labelledby="file-heading"
              className="scroll-mt-8 lg:sticky lg:top-6 lg:col-span-5 lg:self-start"
            >
              <div className="ticket-stub module rounded-[14px] p-4 sm:p-5">
                <h2
                  id="file-heading"
                  className="flex items-center justify-between label"
                >
                  <span>File a ticket</span>
                  <span className="figure">No. {pad2(total + 1)}</span>
                </h2>
                <Composer
                  handle={site.handle}
                  label="Ask a question"
                  placeholder="Describe your question…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                  printer={{ number: pad2(total + 1) }}
                  className="mt-4"
                />
              </div>
              <ol
                aria-label="How support works"
                className="mt-6 grid gap-3 text-sm leading-snug text-soft"
              >
                {STEPS.map((step, i) => (
                  <li
                    key={step}
                    className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline"
                  >
                    <span className="hw-key grid size-7 place-items-center figure text-[0.6875rem] text-ink">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <ModerationStrip className="mt-8" />
            </section>

            <section
              aria-labelledby="tickets-heading"
              className="min-w-0 lg:col-span-7"
            >
              <h2
                id="tickets-heading"
                className="flex items-center justify-between border-b border-line pb-2 label"
              >
                <span>Support log, latest first</span>
                {total > 0 ? (
                  <span className="figure">{pad2(total)} tickets</span>
                ) : null}
              </h2>
              <div className="mt-6">
                <PendingThreads
                  publishedSlugs={items.map((item) => item.slug)}
                />
                <Feed threads={items} startNumber={total} />
                <Pagination page={1} pageCount={pageCount} className="mt-10" />
              </div>
            </section>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
