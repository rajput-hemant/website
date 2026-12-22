import type { Metadata } from "next";
import { Composer } from "@/flavors/broadside/components/ask/composer";
import { Feed } from "@/flavors/broadside/components/ask/feed";
import { ModerationStrip } from "@/flavors/broadside/components/ask/moderation-strip";
import { Pagination } from "@/flavors/broadside/components/ask/pagination";
import { PendingThreads } from "@/flavors/broadside/components/ask/pending";
import { Page } from "@/flavors/broadside/components/site/page";
import { pad2 } from "@/flavors/broadside/lib/plates";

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

const steps: readonly { title: string; body: string }[] = [
  { title: "You write", body: "A question, a thought, or just hello." },
  { title: "I read it", body: "Every note is read by hand before it appears." },
  {
    title: "It goes up",
    body: "I answer under the same request, and both are public.",
  },
];

/** The book's three steps, as a ruled strip of three columns under the slip. */
function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="mt-10">
      <h2 id="how-heading" className="border-b-2 border-ink pb-2 meta text-ink">
        How the letters page works
      </h2>
      <ol className="grid md:grid-cols-3 md:divide-x md:divide-line-strong">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-line-strong py-4 md:border-b-0 md:px-5 md:first:pl-0"
          >
            <span
              aria-hidden
              className="figure text-[2.25rem] leading-none text-signal-ink"
            >
              {pad2(i + 1)}
            </span>
            <span>
              <span className="block font-display text-[1.5rem] leading-tight font-extrabold tracking-[-0.03em]">
                {step.title}
              </span>
              <span className="mt-1 block text-soft">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Sheet 06, the letters page: write in on the slip, and every letter that
 * has been read is printed below with its reply.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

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
                Sheet 06 · Letters to the page · {total}{" "}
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
            <div className="letter-slip max-w-4xl">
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
            <HowItWorks />
          </section>

          <section
            aria-labelledby="requests-heading"
            className="mt-[clamp(3rem,2rem+4vw,6rem)]"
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
