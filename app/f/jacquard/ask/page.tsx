import type { Metadata } from "next";
import { Composer } from "@/flavors/jacquard/components/ask/composer";
import { Feed } from "@/flavors/jacquard/components/ask/feed";
import { ModerationStrip } from "@/flavors/jacquard/components/ask/moderation-strip";
import { Pagination } from "@/flavors/jacquard/components/ask/pagination";
import { PendingThreads } from "@/flavors/jacquard/components/ask/pending";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { questionWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";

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

/** The sampler board: pin a question; the answers are stitched beside it. */
export default async function AskPage() {
  const { items, total, pageCount } = await loadAskList(1);

  const weave = questionWeave(
    items.map((q) => ({
      id: q.id,
      answered: q.replies.some((reply) => reply.by === "owner"),
    }))
  );

  return (
    <Page>
      <OwnerProvider>
        <CardHead
          card={7}
          kicker="Sampler board"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Pin a question to the board, or answer one already there."
          facts={[
            `${count(total, "question")} pinned`,
            <a
              key="rss"
              href="/ask/feed.xml"
              className="thread-link inline-flex min-h-6 items-center"
            >
              RSS feed
            </a>,
          ]}
        />

        <div className="mx-auto mt-12 grid w-full max-w-[90rem] gap-x-12 gap-y-14 px-gutter lg:grid-cols-[minmax(19rem,25rem)_minmax(0,1fr)]">
          <section
            id="start"
            aria-label="Ask a question"
            className="scroll-mt-8 lg:sticky lg:top-6 lg:self-start"
          >
            <div className="relative rounded-[3px] border-2 border-dashed border-rule-strong bg-ground px-5 pt-7 pb-5 sm:px-6">
              <i
                aria-hidden
                className="absolute -top-1.5 left-6 size-3 rounded-full bg-madder shadow-[0_2px_0_rgb(0_0_0/0.25)]"
              />
              <p className="label">A blank sampler</p>
              <Composer
                label="Ask a question"
                placeholder="Pin a question…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </div>
            <ModerationStrip className="mt-6" />
            <div className="mt-8 grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)] items-start gap-5 border-t border-rule-strong pt-5">
              <SceneSlot
                route="ask"
                weave={weave}
                caption="One pick per question, answered ones in woad."
                className="w-full"
              />
              <div>
                <h2 id="how-heading" className="label">
                  How the board works
                </h2>
                <ol className="mt-3 grid gap-2 text-sm leading-snug text-ink-soft">
                  <li>
                    1. Every question is read by hand before it is pinned.
                  </li>
                  <li>2. I answer myself, in the same thread.</li>
                  <li>
                    3. Once approved, a question and its answers are public.
                  </li>
                </ol>
              </div>
            </div>
          </section>

          <section aria-labelledby="board-heading" className="min-w-0">
            <h2
              id="board-heading"
              className="flex items-baseline justify-between gap-4 border-b border-rule-strong pb-3 text-h3"
            >
              On the board
              {total > 0 ? <span className="label">{total} pinned</span> : null}
            </h2>
            <div className="mt-10">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-12" />
            </div>
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
