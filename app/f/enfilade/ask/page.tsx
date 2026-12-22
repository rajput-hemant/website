import type { Metadata } from "next";
import { Composer } from "@/flavors/enfilade/components/ask/composer";
import { Feed } from "@/flavors/enfilade/components/ask/feed";
import { ModerationStrip } from "@/flavors/enfilade/components/ask/moderation-strip";
import { Pagination } from "@/flavors/enfilade/components/ask/pagination";
import { PendingThreads } from "@/flavors/enfilade/components/ask/pending";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { SectionHead } from "@/flavors/enfilade/components/primitives/section-head";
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

/** The panel request book: every question on its own card, the answer engraved beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          gallery={null}
          room="Visitor book"
          title="Ask"
          lede="Curious about a work, how I work, or anything else? Write in the visitor book, or answer someone already there."
          meta={[
            { label: "Entries", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-patina underline-offset-[0.2em]"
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
              ownerName={site.name}
              label="Ask a question"
              placeholder="Write in the book…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line-strong pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="smallcaps">
                How the visitor book works
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, under the same entry.</li>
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
          aria-labelledby="requests-heading"
          className="mt-section"
        >
          <SectionHead
            id="requests-heading"
            kicker="In the visitor book"
            title="Latest questions"
            aside={total > 0 ? `${total} entries` : undefined}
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
