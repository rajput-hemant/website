import type { Metadata } from "next";
import { Composer } from "@/flavors/equipoise/components/ask/composer";
import { Correspondence } from "@/flavors/equipoise/components/ask/correspondence";
import { Feed } from "@/flavors/equipoise/components/ask/feed";
import { ModerationStrip } from "@/flavors/equipoise/components/ask/moderation-strip";
import { Pagination } from "@/flavors/equipoise/components/ask/pagination";
import { PendingThreads } from "@/flavors/equipoise/components/ask/pending";
import { Scale } from "@/flavors/equipoise/components/objects/scale";
import { Page } from "@/flavors/equipoise/components/site/page";
import { plural } from "@/flavors/equipoise/lib/collection";
import { correspondence, readScale } from "@/flavors/equipoise/lib/scale";

import { loadAskList } from "@/lib/ask/pages/load";
import { askMetadata } from "@/lib/ask/pages/metadata";
import { getSiteIdentity } from "@/lib/data";
import { getAllPublishedQuestions } from "@/lib/markdown/questions";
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

/**
 * Correspondence: a sheet of letter paper to write on, then every letter
 * in the order it arrived, each answer set beneath it.
 */
export default async function AskPage() {
  const site = await getSiteIdentity();
  const [{ items, total, pageCount }, published] = await Promise.all([
    loadAskList(1),
    getAllPublishedQuestions(),
  ]);
  const weights = correspondence(published);

  return (
    <Page>
      <OwnerProvider>
        <Correspondence
          part="Correspondence"
          title="Ask"
          lede="Curious about something I built, how I work, or anything else? Write a letter, or answer one already here."
          aside={
            <div className="mt-8 border-t border-line-strong pt-4">
              <h2 className="label">How it works</h2>
              <ol className="mt-3 grid gap-2 text-sm leading-snug text-soft">
                <li>1. Every note is read by hand before it appears.</li>
                <li>2. I answer myself, under the same letter.</li>
                <li>
                  3. Once approved, a question and its replies are public.
                </li>
              </ol>
              <p className="mt-4 text-sm">
                {plural(total, "letter")} so far ·{" "}
                <a
                  href="/ask/feed.xml"
                  className="underline decoration-red underline-offset-[0.2em]"
                >
                  RSS
                </a>
              </p>
            </div>
          }
        >
          <section
            id="start"
            aria-label="Ask a question"
            className="scroll-mt-8"
          >
            <div className="eq-paper eq-letterpaper p-[clamp(1rem,0.6rem+1.6vw,2rem)]">
              <Composer
                handle={site.name}
                label="Ask a question"
                placeholder="Write your letter…"
                expandedPlaceholder="A question, a thought, or just hello."
                collapsible
              />
            </div>
            <ModerationStrip className="mt-8" />
          </section>

          <section aria-labelledby="letters-heading" className="mt-section">
            <h2
              id="letters-heading"
              className="eq-desk-heading border-b border-line-strong pb-3 caption text-h3"
            >
              Letters received
            </h2>
            <figure
              aria-labelledby="balance-heading"
              className="eq-desk-balance mt-8 grid items-end gap-x-10 gap-y-4 sm:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]"
            >
              <Scale
                letters={weights.letters}
                answers={weights.answers}
                className="mx-auto w-full max-w-[21rem]"
              />
              <figcaption className="pb-14">
                <p id="balance-heading" className="label">
                  The desk balance
                </p>
                <p className="mt-3 max-w-[38ch] caption text-lead">
                  {readScale(weights)}
                </p>
                <p
                  className="mt-3 max-w-[44ch] text-sm text-soft"
                  data-print="hide"
                >
                  <span className="hidden motion:inline">
                    <span className="hidden fine:inline">
                      Press a pan, or drag the beam sideways: it swings and
                      settles where the letters put it.{" "}
                    </span>
                    <span className="fine:hidden">
                      Tap a pan, or drag the beam sideways: it swings and
                      settles where the letters put it.{" "}
                    </span>
                  </span>
                  A letter you write weighs on the left pan as it grows.
                </p>
              </figcaption>
            </figure>
            <div className="eq-letters mt-10">
              <PendingThreads publishedSlugs={items.map((item) => item.slug)} />
              <Feed threads={items} startNumber={total} />
              <Pagination page={1} pageCount={pageCount} className="mt-10" />
            </div>
          </section>
        </Correspondence>
      </OwnerProvider>
    </Page>
  );
}
