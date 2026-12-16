import type { Metadata } from "next";
import { Composer } from "@/flavors/runout/components/ask/composer";
import { Feed } from "@/flavors/runout/components/ask/feed";
import { ModerationStrip } from "@/flavors/runout/components/ask/moderation-strip";
import { Pagination } from "@/flavors/runout/components/ask/pagination";
import { PendingThreads } from "@/flavors/runout/components/ask/pending";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";
import { SectionHead } from "@/flavors/runout/components/ui/section-head";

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

/** Correspondence: letters to the label, each answered under it, newest first. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          number={6}
          kicker="Correspondence"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write to the label, or answer a letter already here."
          meta={[
            { label: "Letters", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-accent underline-offset-[0.24em]"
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
          className="mt-[clamp(3rem,2rem+3vw,5rem)] scroll-mt-8"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <Composer
              handle={site.handle}
              label="Ask a question"
              placeholder="Write your letter…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line-strong pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="mono">
                How letters work
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every letter is read by hand before it appears.</li>
                <li>2. I answer myself, under the same letter.</li>
                <li>3. Once approved, a letter and its replies are public.</li>
              </ol>
            </aside>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="requests-heading"
          className="mt-section"
        >
          <SectionHead
            id="requests-heading"
            kicker="Received"
            title="Latest letters"
            aside={total > 0 ? `${total} letters` : undefined}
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
