import type { Metadata } from "next";
import { AskPagination } from "@/flavors/surface/components/ask/ask-pagination";
import { ChatComposer } from "@/flavors/surface/components/ask/chat-composer";
import { ChatFeed } from "@/flavors/surface/components/ask/chat-feed";
import { ModerationStrip } from "@/flavors/surface/components/ask/moderation-strip";
import { PendingThreads } from "@/flavors/surface/components/ask/pending-echo";
import { TalkKey } from "@/flavors/surface/components/ask/talk-key";
import { threadKnob } from "@/flavors/surface/components/ask/thread-knob";
import { QueueBargraph } from "@/flavors/surface/components/instruments/bargraph";
import {
  ChannelHead,
  KnobModule,
} from "@/flavors/surface/components/site/channel-page";
import { Page } from "@/flavors/surface/components/site/page";
import { Legend } from "@/flavors/surface/components/ui/primitives";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";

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

/**
 * The talkback channel: key the Talk button (or just start typing) to send
 * a message down the line; the channel log below holds every approved
 * conversation, and the intercom master on the right counts them and turns
 * through them.
 */
export default async function AskPage() {
  const { items, total, pageCount } = await loadAskList(1);
  const knob = threadKnob(items);

  return (
    <OwnerProvider>
      <Page className="px-4 md:px-6 lg:px-12">
        <ChannelHead
          ch="06"
          name="Talkback"
          aside={
            <a
              href="/ask/feed.xml"
              className="underline underline-offset-2 fine:hover:text-ink"
            >
              RSS feed
            </a>
          }
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Ask here, or reply to a conversation already running. I read every message before it appears."
        />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
          <div className="min-w-0">
            <section
              id="start"
              aria-labelledby="talkback-title"
              className="talkback mod grid gap-5 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <TalkKey field="start" />
                  <div>
                    <h2 id="talkback-title" className="legend">
                      Talkback
                    </h2>
                    <p
                      aria-hidden
                      className="legend mt-1.5 flex items-center gap-2 text-[0.6875rem]"
                    >
                      <span className="led on-air-lamp" />
                      <span className="on-air-standby">Standby</span>
                      <span className="on-air-live">On air</span>
                    </p>
                  </div>
                </div>
                <HowThisWorks />
              </div>
              <ChatComposer
                label="Ask a question"
                placeholder="Ask a question…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </section>

            <ModerationStrip className="mt-8" />

            <section aria-labelledby="conversations" className="mt-14">
              <div className="seam-b flex items-baseline justify-between gap-4 pb-3">
                <h2 id="conversations" className="text-h3 tracking-[-0.012em]">
                  Channel log
                </h2>
                {total > 0 && <Legend as="span">{total} in the log</Legend>}
              </div>
              <div className="mt-6">
                <PendingThreads
                  publishedSlugs={items.map((item) => item.slug)}
                />
                <ChatFeed threads={items} startNumber={total} />
              </div>
              <AskPagination page={1} pageCount={pageCount} className="mt-10" />
            </section>
          </div>

          <aside
            aria-label="Intercom"
            data-print="hide"
            className="grid gap-4 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]"
          >
            <div className="mod p-2.5">
              <div className="glass flex items-end gap-5 px-4 pt-2.5 pb-3">
                <div>
                  <p className="legend mb-1.5 text-[0.6875rem]">Answered</p>
                  <Seg
                    value={pad2(total)}
                    label={`${total} conversations`}
                    className="h-10"
                  />
                </div>
                <div>
                  <p className="legend mb-1.5 text-[0.6875rem]">Queue</p>
                  <QueueBargraph
                    publishedSlugs={items.map((item) => item.slug)}
                  />
                </div>
              </div>
            </div>
            <KnobModule
              items={knob.items}
              unit={knob.unit}
              label={knob.label}
              initial={knob.initial}
              empty={knob.empty}
            />
          </aside>
        </div>
      </Page>
    </OwnerProvider>
  );
}

/** The line notes beside the talkback: what happens once a message is sent. */
function HowThisWorks() {
  return (
    <div className="max-w-[26rem]">
      <h3 className="sr-only">How this works</h3>
      <ol className="grid gap-1 text-sm leading-snug text-ink-2">
        <li>Every message is read by hand before it appears.</li>
        <li>I reply myself, in the same thread.</li>
        <li>Once approved, a conversation and its replies are public.</li>
      </ol>
    </div>
  );
}
