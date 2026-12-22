import type { Metadata } from "next";
import { AskPagination } from "@/flavors/survey/components/ask/ask-pagination";
import { ChatComposer } from "@/flavors/survey/components/ask/chat-composer";
import { ChatFeed } from "@/flavors/survey/components/ask/chat-feed";
import { ModerationStrip } from "@/flavors/survey/components/ask/moderation-strip";
import { PendingThreads } from "@/flavors/survey/components/ask/pending-echo";
import { CairnLabel } from "@/flavors/survey/components/sheet/band-lettering";
import { GroundBand } from "@/flavors/survey/components/sheet/ground-band";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { getRelief } from "@/flavors/survey/lib/sheet";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

const description =
  "Questions, comments and hellos, as open conversations. Every visitor message is read and approved before it appears.";

export function generateMetadata(): Promise<Metadata> {
  return askMetadata({
    title: "Ask",
    description,
    path: "/ask",
    siteImage: false,
  });
}

/** The field notebook: questions are entries, and answers are written beside them. */
export default async function AskPage() {
  const [{ items, total, pageCount }, relief] = await Promise.all([
    loadAskList(1),
    getRelief(),
  ]);

  return (
    <Page>
      <OwnerProvider>
        <SheetHead
          current="/ask"
          place="Field notebook"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write it in the notebook, or reply to an entry already there."
          facts={[
            { label: "Entries", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="inline-flex min-h-6 items-center underline decoration-contour underline-offset-[0.35em]"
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
          className="mt-6 sm:mt-8"
        >
          {/* The notebook first; its cairn on the current summit beside it. */}
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="grid gap-6 lg:col-span-7">
              <ChatComposer
                label="Write in the notebook"
                placeholder="Ask a question…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
              <aside
                aria-labelledby="how-heading"
                className="border border-rule-strong p-5"
              >
                <h2 id="how-heading" className="caps">
                  How the notebook works
                </h2>
                <ol className="mt-3 grid gap-2 font-serif text-[1.0625rem] italic">
                  <li>Every entry is read by hand before it appears.</li>
                  <li>I answer myself, in the same entry.</li>
                  <li>Once approved, an entry and its replies are public.</li>
                </ol>
              </aside>
            </div>
            <GroundBand
              relief={relief}
              route="ask"
              notebook={{ count: total }}
              caption="The notebook's cairn, on the current summit"
              overlay={<CairnLabel relief={relief} count={total} />}
              className="lg:col-span-5"
            />
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="entries-heading"
          className="mt-section"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-[1.5px] border-rule-strong pb-3">
            <h2
              id="entries-heading"
              className="spaced text-h3 tracking-[0.2em]"
            >
              Latest conversations
            </h2>
            {total > 0 ? (
              <p className="caps text-ink-faint tabular-nums">
                {total} written
              </p>
            ) : null}
          </div>
          <div className="mt-8">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <ChatFeed threads={items} startNumber={total} />
            <AskPagination page={1} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
