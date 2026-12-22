import type { Metadata } from "next";
import { Composer } from "@/flavors/lens/components/ask/composer";
import { Feed } from "@/flavors/lens/components/ask/feed";
import { ModerationStrip } from "@/flavors/lens/components/ask/moderation-strip";
import { Pagination } from "@/flavors/lens/components/ask/pagination";
import { PendingThreads } from "@/flavors/lens/components/ask/pending";
import { Page } from "@/flavors/lens/components/site/page";
import { linkClass } from "@/flavors/lens/components/ui/link-class";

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

const steps = [
  "Every note is read by hand before it appears.",
  "I answer myself, in the same thread.",
  "Once approved, a question and its replies are public.",
];

/**
 * The correspondence: an observation slip to write on, the three steps a
 * note goes through along the axis, then every question in the open, each
 * under its number, and the filter wheel to earlier pages.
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
          className="mx-auto mt-12 grid max-w-[100rem] scroll-mt-8 gap-x-16 gap-y-10 px-gutter lg:grid-cols-[minmax(0,1fr)_20rem]"
        >
          <div className="slip">
            <Composer
              author={site.name}
              label="Ask a question"
              placeholder="Write your question…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
            />
          </div>
          <aside aria-labelledby="how-heading" className="relative">
            <h2 id="how-heading" className="micro">
              <span className="text-ink">The path</span> of a note
            </h2>
            <ol className="relative mt-5 grid gap-6 border-l border-beam pl-6">
              {steps.map((step, i) => (
                <li key={step} className="relative text-sm leading-snug">
                  <span
                    aria-hidden
                    className="absolute top-0.5 -left-[1.95rem] grid size-4 place-items-center rounded-full bg-ground text-[0.625rem] text-beam shadow-[inset_0_0_0_1px_var(--color-beam)]"
                  >
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </aside>
          <ModerationStrip className="lg:col-span-2" />
        </section>

        <section
          aria-labelledby="questions-heading"
          className="mx-auto mt-section max-w-[100rem] px-gutter"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6">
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
