import type { Metadata } from "next";
import { Composer } from "@/flavors/device/components/ask/composer";
import { Feed } from "@/flavors/device/components/ask/feed";
import { ModerationStrip } from "@/flavors/device/components/ask/moderation-strip";
import { Pagination } from "@/flavors/device/components/ask/pagination";
import { PendingThreads } from "@/flavors/device/components/ask/pending";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { Container } from "@/flavors/device/components/ui/container";
import { SectionHead } from "@/flavors/device/components/ui/section-head";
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

/** Support: file a ticket, or read the log of answered ones. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          href="/ask"
          title="Ask"
          lede="Curious about a program, a revision, or how the work gets made? File a ticket, or add to one already open."
          meta={[
            { label: "Tickets", value: pad2(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-line-strong underline-offset-[0.2em] fine:hover:decoration-signal"
                >
                  RSS
                </a>
              ),
            },
          ]}
        />

        <Container
          as="section"
          id="start"
          aria-label="Ask a question"
          className="mt-section scroll-mt-8"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <Composer
              handle={site.handle}
              label="Ask a question"
              placeholder="Describe your question…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line-strong pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="label">
                How support works
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li className="grid grid-cols-[2rem_1fr]">
                  <span className="figure text-ink">01</span>A person reads
                  every ticket before it appears.
                </li>
                <li className="grid grid-cols-[2rem_1fr]">
                  <span className="figure text-ink">02</span>I answer myself, on
                  the same ticket.
                </li>
                <li className="grid grid-cols-[2rem_1fr]">
                  <span className="figure text-ink">03</span>Once approved, a
                  ticket and its replies are public.
                </li>
              </ol>
            </aside>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="tickets-heading"
          className="mt-section"
        >
          <SectionHead
            id="tickets-heading"
            kicker="Support log"
            title="Latest tickets"
            aside={total > 0 ? `${total} tickets` : undefined}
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
