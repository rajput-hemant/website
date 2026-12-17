import type { Metadata } from "next";
import { Composer } from "@/flavors/press/components/ask/composer";
import { Feed } from "@/flavors/press/components/ask/feed";
import { ModerationStrip } from "@/flavors/press/components/ask/moderation-strip";
import { Pagination } from "@/flavors/press/components/ask/pagination";
import { PendingThreads } from "@/flavors/press/components/ask/pending";
import {
  FlagsPoster,
  TrayPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { Block as Container } from "@/flavors/press/components/sheet/block";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { SheetRule } from "@/flavors/press/components/sheet/sheet-rule";
import { Page } from "@/flavors/press/components/site/page";
import { VIEW, viewData } from "@/flavors/press/lib/scene/views";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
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

/** The corrections sheet: send a query in the margin; the author answers on the proof. */
export default async function AskPage() {
  const { items, total, pageCount } = await loadAskList(1);
  const answered = items.map((q) => q.replies.some((r) => r.by === "owner"));

  return (
    <Page>
      <OwnerProvider>
        <InnerSheet
          route="ask"
          sheet={7}
          caption="Fig. 2  The press prints the query you point at."
          head={
            <SheetHead
              sheet={7}
              job="Corrections sheet"
              title="Ask"
              lede="Curious about something I built, how I work, or anything else? Mark a query on the sheet, or answer one already there."
              facts={[
                { label: "Queries", value: String(total) },
                {
                  label: "Feed",
                  value: (
                    <a
                      href="/ask/feed.xml"
                      className="underline decoration-pink decoration-2 underline-offset-[0.2em]"
                    >
                      RSS
                    </a>
                  ),
                },
              ]}
            />
          }
        >
          <Container
            as="section"
            id="start"
            aria-label="Send a query"
            className="mt-block scroll-mt-8"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <Composer
                label="Send a query"
                placeholder="Mark a query…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
                className="lg:col-span-8"
              />
              <aside
                aria-labelledby="how-heading"
                className="border-t-2 border-ink pt-4 lg:col-span-4"
              >
                <h2 id="how-heading" className="slug">
                  How the sheet works
                </h2>
                <ol className="mt-3 grid gap-2 text-sm leading-snug">
                  <li>1. Every query is read by hand before it appears.</li>
                  <li>2. I answer myself, in the same thread.</li>
                  <li>3. Once approved, a query and its replies are public.</li>
                </ol>
                {/* An in-tray holding a sheet for each query of yours awaiting approval. */}
                <ViewSlot
                  id={VIEW.tray}
                  className="mt-5 h-24 w-48"
                  poster={<TrayPoster />}
                />
              </aside>
            </div>
            <ModerationStrip className="mt-8" />
          </Container>

          <Container
            as="section"
            aria-labelledby="queries-heading"
            className="mt-block"
          >
            <SheetRule
              id="queries-heading"
              title="Latest queries"
              note={
                total > 0 ? `${total} marked in the margin` : "Margin clean"
              }
            />
            <div className="mt-8">
              {/* A flag on the pin board for each query: blue answered, pink waiting. */}
              {items.length > 0 ? (
                <ViewSlot
                  id={VIEW.flags}
                  data={viewData<typeof VIEW.flags>({ answered })}
                  className="mb-6 h-14 w-full"
                  poster={<FlagsPoster answered={answered} />}
                />
              ) : null}
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-10" />
            </div>
          </Container>
        </InnerSheet>
      </OwnerProvider>
    </Page>
  );
}
