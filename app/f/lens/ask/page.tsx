import type { Metadata } from "next";
import { Composer } from "@/flavors/lens/components/ask/composer";
import { Feed } from "@/flavors/lens/components/ask/feed";
import { ModerationStrip } from "@/flavors/lens/components/ask/moderation-strip";
import { Pagination } from "@/flavors/lens/components/ask/pagination";
import { PendingThreads } from "@/flavors/lens/components/ask/pending";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { SectionHead } from "@/flavors/lens/components/ui/section-head";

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

/** The correspondence: every question in the open, the answer set beside it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          plate="06"
          kicker="Correspondence"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Ask in the open, or answer a question already here."
          meta={[
            { label: "Questions", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-line-strong underline-offset-[0.28em] fine:hover:text-beam"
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
              placeholder="Write your question…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="micro">
                How it works
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, in the same thread.</li>
                <li>
                  3. Once approved, a question and its replies are public.
                </li>
              </ol>
            </aside>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="questions-heading"
          className="mt-section pb-section"
        >
          <SectionHead
            id="questions-heading"
            kicker="In the open"
            title="Latest questions"
            aside={total > 0 ? `${total} questions` : undefined}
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
