import type { Metadata } from "next";
import { Composer } from "@/flavors/broadside/components/ask/composer";
import { Feed } from "@/flavors/broadside/components/ask/feed";
import { ModerationStrip } from "@/flavors/broadside/components/ask/moderation-strip";
import { Pagination } from "@/flavors/broadside/components/ask/pagination";
import { PendingThreads } from "@/flavors/broadside/components/ask/pending";
import { Page } from "@/flavors/broadside/components/site/page";
import { Container } from "@/flavors/broadside/components/ui/container";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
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

/**
 * The book's three steps, set as large as the header's side column allows.
 * Phones get them under the slip instead, so the slip stays near the top.
 */
function HowItWorks({ id, className }: { id: string; className: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="border-b-2 border-ink pb-3 meta">
        How it works
      </h2>
      <ol>
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-x-4 border-b border-line-strong py-5"
          >
            <span
              aria-hidden
              className="figure text-[2.5rem] leading-none text-signal-ink"
            >
              {pad2(i + 1)}
            </span>
            <span>
              <span className="block font-display text-h3 font-extrabold tracking-[-0.03em]">
                {step.title}
              </span>
              <span className="mt-1.5 block text-soft">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The request book: every question on its own card, the answer set beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          n="06"
          kicker="Request book"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write a question in the book, or answer one already there."
          meta={[
            { label: "Requests", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-signal underline-offset-[0.2em]"
                >
                  RSS
                </a>
              ),
            },
          ]}
          side={<HowItWorks id="how-heading" className="pt-4 max-lg:hidden" />}
        />

        <Container
          as="section"
          id="start"
          aria-label="Ask a question"
          className="mt-section scroll-mt-8"
        >
          <div className="max-w-4xl">
            <Composer
              handle={site.handle}
              label="Ask a question"
              placeholder="Write your request…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              note={false}
            />
          </div>
          <HowItWorks id="how-heading-phone" className="mt-12 lg:hidden" />
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="requests-heading"
          className="mt-section"
        >
          <SectionHead
            id="requests-heading"
            n="In the book"
            title="Latest questions"
            aside={total > 0 ? `${total} requests` : undefined}
          />
          <div className="mt-8">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
