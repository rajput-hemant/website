import type { Metadata } from "next";
import { Composer } from "@/flavors/mission/components/ask/composer";
import { Feed } from "@/flavors/mission/components/ask/feed";
import { ModerationStrip } from "@/flavors/mission/components/ask/moderation-strip";
import { Pagination } from "@/flavors/mission/components/ask/pagination";
import { PendingThreads } from "@/flavors/mission/components/ask/pending";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { SceneSlot } from "@/flavors/mission/components/site/scene-slot";
import { Container } from "@/flavors/mission/components/ui/container";
import { SectionHead } from "@/flavors/mission/components/ui/section-head";
import { flightPlan } from "@/flavors/mission/lib/flight";
import { boardFor } from "@/flavors/mission/lib/scene/poses";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { getExperience, getProjects } from "@/lib/data";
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

/** Capcom: open a channel with a question; the answers come back on the same loop. */
export default async function AskPage() {
  const [{ items, total, pageCount }, projects, experience] = await Promise.all(
    [loadAskList(1), getProjects(), getExperience()]
  );

  return (
    <Page>
      <OwnerProvider>
        <ManualHead
          section="7.0"
          job="Capcom · the loop"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Open a channel, or reply to a transmission already on the loop."
          facts={[
            { label: "Transcripts", value: `${total} on the loop` },
            { label: "Moderation", value: "Read by hand" },
            {
              label: "Feed",
              value: (
                <a href="/ask/feed.xml" className="rule-link">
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
          <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start">
            <div className="grid gap-8">
              <div className="ptt">
                <p aria-hidden className="ptt-head">
                  <b>Push to talk</b>
                  <span>Ground to crew · open loop</span>
                </p>
                <Composer
                  label="Ask a question"
                  placeholder="Open a channel…"
                  expandedPlaceholder="A question, a thought, or just hello."
                  collapsible
                />
                <dl className="ptt-loop">
                  <div>
                    <dt>Next transmission</dt>
                    <dd>TX {String(total + 1).padStart(3, "0")}</dd>
                  </div>
                  <div>
                    <dt>On the loop</dt>
                    <dd>{total}</dd>
                  </div>
                  <div>
                    <dt>Release</dt>
                    <dd>After a read</dd>
                  </div>
                </dl>
              </div>
              <section aria-labelledby="how-heading">
                <h2 id="how-heading" className="label text-ink-soft">
                  <b className="font-semibold text-ink">Procedure 7-A</b>
                  &nbsp; How the loop works
                </h2>
                <ol className="procedure mt-3">
                  <li>
                    <b>Transmit</b>
                    Every transmission is read by hand before it goes out.
                  </li>
                  <li>
                    <b>Answer</b>I answer myself, on the same channel.
                  </li>
                  <li>
                    <b>Release</b>
                    Once approved, the transcript is public.
                  </li>
                </ol>
              </section>
            </div>
            <SceneSlot
              route="ask"
              board={boardFor(flightPlan(experience, projects, new Date()))}
              title="The loop"
              caption="Transmit, and the signal climbs from the ground station to the crew."
              className="mx-auto w-full max-w-[22rem] lg:max-w-none"
              stageClassName="aspect-square lg:aspect-auto lg:h-[22rem]"
            />
          </div>
          <ModerationStrip className="mt-8" />
        </Container>

        <Container
          as="section"
          aria-labelledby="board-heading"
          className="mt-section"
        >
          <SectionHead
            id="board-heading"
            title="Transcripts"
            size="h2"
            number="7.1"
            aside={total > 0 ? `${total} on the loop` : undefined}
          />
          <div className="mt-12">
            <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
            <Feed threads={items} startNumber={total} />
            <Pagination page={1} pageCount={pageCount} className="mt-12" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
