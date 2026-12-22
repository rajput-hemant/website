import type { Metadata } from "next";
import { AskPagination } from "@/flavors/drawing-set/components/ask/ask-pagination";
import { ChatComposer } from "@/flavors/drawing-set/components/ask/chat-composer";
import { ChatFeed } from "@/flavors/drawing-set/components/ask/chat-feed";
import { ModerationStrip } from "@/flavors/drawing-set/components/ask/moderation-strip";
import { PendingThreads } from "@/flavors/drawing-set/components/ask/pending-echo";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page, SceneSlot } from "@/flavors/drawing-set/components/site";
import { SceneView } from "@/flavors/drawing-set/components/site/scene-view";
import { Container } from "@/flavors/drawing-set/components/ui";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { getSiteIdentity } from "@/lib/data";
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

const rssLinkClass =
  "inline-flex min-h-11 items-center gap-1.5 underline underline-offset-2 transition-colors hover:text-accent";

export default async function AskPage() {
  const [{ items, total, pageCount }, site] = await Promise.all([
    loadAskList(1),
    getSiteIdentity(),
  ]);

  return (
    <Page>
      <OwnerProvider>
        <Container>
          <SheetHead
            sheet="06"
            kind="RFI log"
            title="Questions (RFI)"
            note="Curious about something I built, how I work, or anything else? Submit an RFI or reply to one already filed. Every message is read by hand before it's filed here."
            facts={[
              {
                label: "Feed",
                value: (
                  <a href="/ask/feed.xml" className={rssLinkClass}>
                    RSS
                  </a>
                ),
              },
            ]}
          />

          {/* The RFI form on the left, the procedure and the tray the slip lands in on the right; a sent slip flies across (K1). */}
          <div className="relative mt-14 md:mt-20">
            <div className="grid border border-line-strong lg:grid-cols-12">
              <section
                id="start"
                aria-labelledby="rfi-form"
                className="lg:col-span-8 lg:border-r lg:border-line-strong"
              >
                <h2
                  id="rfi-form"
                  className="grid grid-cols-2 border-b border-line-strong font-mono text-mono-xs tracking-[0.08em] uppercase sm:grid-cols-[auto_1fr_auto]"
                >
                  <span className="border-r border-line-strong px-4 py-3 text-accent">
                    RFI {String(total + 1).padStart(3, "0")}
                  </span>
                  <span className="px-4 py-3 text-ink-soft">
                    Request for information
                  </span>
                  <span className="col-span-2 border-t border-line-strong px-4 py-3 text-ink-faint sm:col-span-1 sm:border-t-0 sm:border-l">
                    To: {site.name}
                  </span>
                </h2>
                <div className="p-4 sm:p-8">
                  <ChatComposer
                    label="Submit an RFI"
                    placeholder="Submit an RFI…"
                    expandedPlaceholder="A question, a thought, or just hello."
                    collapsible
                  />
                </div>
              </section>
              <div className="grid content-start border-t border-line-strong lg:col-span-4 lg:border-t-0">
                <HowThisWorks />
                <div className="relative hidden border-t border-line-strong lg:block">
                  <SceneSlot route="ask" size="fill" className="h-56 min-h-0" />
                  <p
                    aria-hidden
                    className="absolute bottom-2 left-4 font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint uppercase"
                  >
                    Tray: filed RFIs
                  </p>
                </div>
              </div>
            </div>
            <SceneView
              id="flight"
              className="pointer-events-none absolute inset-0"
            />
          </div>

          <ModerationStrip className="mt-4 mb-2" />

          <section
            id="conversations"
            aria-labelledby="register-heading"
            className="mt-section pb-section"
          >
            <h2
              id="register-heading"
              className="flex items-baseline justify-between border-b border-line-strong pb-3 font-display text-[2rem] leading-none text-ink uppercase [font-stretch:66%]"
            >
              RFI register
              {total > 0 && (
                <span className="font-mono text-mono-xs tracking-[0.08em] text-ink-faint tabular-nums">
                  {total} filed
                </span>
              )}
            </h2>
            <div className="mt-8">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <ChatFeed threads={items} startNumber={total} />
              <AskPagination page={1} pageCount={pageCount} className="mt-10" />
            </div>
          </section>
        </Container>
      </OwnerProvider>
    </Page>
  );
}

/** A margin note beside the composer: what happens to a slip once it's sent. */
function HowThisWorks() {
  return (
    <aside aria-labelledby="how-this-works" className="px-5 py-5 sm:px-8">
      <h2
        id="how-this-works"
        className="font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase"
      >
        Procedure
      </h2>
      <ol className="mt-4 grid gap-3 text-sm leading-relaxed text-ink-soft">
        {[
          "Every message is read by hand before it appears.",
          "I reply myself, in the same thread.",
          "Once approved, a conversation and its replies are public.",
        ].map((step, i) => (
          <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)]">
            <span className="pt-0.5 font-mono text-mono-xs text-accent">
              N.{i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </aside>
  );
}
