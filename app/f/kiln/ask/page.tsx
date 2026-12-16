import type { Metadata } from "next";
import { Composer } from "@/flavors/kiln/components/ask/composer";
import { Feed } from "@/flavors/kiln/components/ask/feed";
import { ModerationStrip } from "@/flavors/kiln/components/ask/moderation-strip";
import { Pagination } from "@/flavors/kiln/components/ask/pagination";
import { PendingThreads } from "@/flavors/kiln/components/ask/pending";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { PageHeader } from "@/flavors/kiln/components/ui/page-header";
import { SectionHead } from "@/flavors/kiln/components/ui/section-head";
import { roomOf } from "@/flavors/kiln/content";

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

/** Enquiries to the studio: every question on its own card, the answer beneath it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          room={roomOf("/ask")}
          title="Ask"
          lede="Curious about a piece, how it was made, or anything else? Leave an enquiry at the studio, or answer one already here."
          meta={[
            { label: "Enquiries", value: total },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-accent underline-offset-[0.2em]"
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
              placeholder="Write your enquiry…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line-strong pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="label">
                How enquiries work
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, under the same enquiry.</li>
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
          aria-labelledby="enquiries-heading"
          className="mt-section"
        >
          <SectionHead
            id="enquiries-heading"
            kicker="At the studio"
            title="Latest questions"
            aside={total > 0 ? `${total} enquiries` : undefined}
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
