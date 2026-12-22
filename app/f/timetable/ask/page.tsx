import type { Metadata } from "next";
import { AskPagination } from "@/flavors/timetable/components/ask/ask-pagination";
import { ChatComposer } from "@/flavors/timetable/components/ask/chat-composer";
import { ChatFeed } from "@/flavors/timetable/components/ask/chat-feed";
import { ModerationStrip } from "@/flavors/timetable/components/ask/moderation-strip";
import { PendingThreads } from "@/flavors/timetable/components/ask/pending-echo";
import { Canopy, Fascia } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { InfoPoster } from "@/flavors/timetable/components/site/view-posters";
import { Container } from "@/flavors/timetable/components/ui";
import { FlapText } from "@/flavors/timetable/components/ui/flap-text";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

const pad3 = (n: number) => String(n).padStart(3, "0");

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

/** The information desk: ask at the counter, answers are posted as notices. */
export default async function AskPage() {
  const { items, total, pageCount } = await loadAskList(1);

  return (
    <Page>
      <OwnerProvider>
        <Canopy
          platform="6"
          kicker="Information desk"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Ask at the desk, or reply to a notice already posted."
          meta={[
            { label: "Notices", value: String(total) },
            {
              label: "Feed",
              value: (
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-2 underline-offset-[0.2em]"
                >
                  RSS
                </a>
              ),
            },
          ]}
          scene="ask"
        />

        <Container
          as="section"
          id="start"
          aria-label="Ask a question"
          className="mt-section"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* The ticket window: the booth's sign with the "now serving"
                counter, the glass, the counter ledge. */}
            <div className="lg:col-span-8">
              <div
                data-dark-surface
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-t-[14px] bg-sign px-5 py-3 text-on-sign sm:px-7 dark:shadow-[0_0_0_1px_var(--color-rule)]"
              >
                <p className="flex items-center gap-3 font-mono text-mono-sm font-bold tracking-[0.1em] uppercase">
                  <span
                    aria-hidden
                    className="grid size-8 place-items-center rounded-[4px] bg-signal pt-0.5 font-sans text-base font-extrabold text-signal-ink"
                  >
                    i
                  </span>
                  Window 1 · Enquiries
                </p>
                <p className="flex items-center gap-3 font-mono text-mono-xs font-semibold tracking-[0.1em] text-on-sign-soft uppercase">
                  Now serving
                  <span className="rounded-[4px] bg-board px-2 py-1.5">
                    <FlapText
                      text={pad3(total + 1)}
                      cells={3}
                      size="sm"
                      signal
                    />
                  </span>
                </p>
              </div>
              <div className="border-x-[6px] border-sign bg-[linear-gradient(160deg,rgb(255_255_255/0.5),transparent_40%)] p-4 sm:p-6 dark:border-[#2a3138] dark:bg-[linear-gradient(160deg,rgb(255_255_255/0.05),transparent_40%)]">
                <ChatComposer
                  label="Ask at the desk"
                  placeholder="Ask a question…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                  validator
                />
              </div>
              <div
                aria-hidden
                className="h-4 rounded-b-[6px] bg-[linear-gradient(var(--color-housing-top),var(--color-sign))] shadow-board"
              />
            </div>
            <aside
              aria-labelledby="how-heading"
              className="rounded-lg bg-surface p-5 shadow-[inset_0_0_0_1.5px_var(--color-rule)] lg:col-span-4"
            >
              <SceneView
                id="info"
                poster={<InfoPoster />}
                className="-mt-5 mb-1 h-24 w-full"
              />
              <h2
                id="how-heading"
                className="font-mono text-mono-sm font-bold tracking-[0.08em] text-ink-soft uppercase"
              >
                How the window works
              </h2>
              <ol className="mt-3 grid gap-2 text-[0.9375rem] leading-snug">
                <li>1. Every message is read by hand before it appears.</li>
                <li>2. I reply myself, in the same thread.</li>
                <li>3. Once approved, a notice and its replies are public.</li>
              </ol>
              <p className="mt-4 border-t border-rule pt-3 font-mono text-mono-xs text-ink-soft">
                The next notice posted will be number {pad3(total + 1)}.
              </p>
            </aside>
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="notices-heading"
          className="mt-section"
        >
          <Fascia
            id="notices-heading"
            kicker="Notices"
            title="Latest conversations"
            aside={total > 0 ? `${total} posted` : undefined}
          />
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
