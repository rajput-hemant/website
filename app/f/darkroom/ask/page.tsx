import type { Metadata } from "next";
import { Composer } from "@/flavors/darkroom/components/ask/composer";
import { Feed } from "@/flavors/darkroom/components/ask/feed";
import { ModerationStrip } from "@/flavors/darkroom/components/ask/moderation-strip";
import { Pagination } from "@/flavors/darkroom/components/ask/pagination";
import { PendingThreads } from "@/flavors/darkroom/components/ask/pending";
import { Page } from "@/flavors/darkroom/components/site/page";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";
import { Container } from "@/flavors/darkroom/components/ui/container";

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

/** The sleeves: every question in its own glassine, the answer written beside it. */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <TitleRow
          frame="▸06"
          kicker="The file box"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write on a blank sleeve, or answer one already filed."
          facts={[
            { label: "Sleeves", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-grease underline-offset-[0.2em]"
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
          className="mt-10 scroll-mt-8"
        >
          <div className="blank-label grid gap-8 rounded-[3px] p-[clamp(1rem,0.6rem+1.5vw,2rem)] lg:grid-cols-12 lg:items-start">
            <Composer
              handle={site.handle}
              label="Ask a question"
              placeholder="Write on the sleeve…"
              expandedPlaceholder="A question, a thought, or just hello."
              collapsible
              className="lg:col-span-8"
            />
            <aside
              aria-labelledby="how-heading"
              className="border-t border-line-strong pt-4 lg:col-span-4"
            >
              <h2 id="how-heading" className="edge">
                How the sleeves work
              </h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, in the same sleeve.</li>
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
          aria-labelledby="sleeves-heading"
          className="mt-section"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5">
            <h2 id="sleeves-heading" className="text-h2">
              In the file
            </h2>
            {total > 0 ? <p className="edge">{total} sleeves</p> : null}
          </div>
          <div>
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
