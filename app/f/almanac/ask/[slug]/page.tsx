import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MoonGlyph } from "@/flavors/almanac/components/almanac/moon-glyph";
import {
  letterLabel,
  visitorName,
} from "@/flavors/almanac/components/ask/labels";
import { Thread } from "@/flavors/almanac/components/ask/thread";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { moonPhase, phaseName } from "@/flavors/almanac/lib/moon";
import { epoch } from "@/flavors/almanac/lib/sky";

import { questionMetadata, questionStaticParams } from "@/lib/ask/pages/load";
import { getSiteIdentity } from "@/lib/data";
import { formatTimestamp } from "@/lib/format";
import {
  findPublishedQuestion,
  getAllPublishedQuestions,
} from "@/lib/markdown/questions";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

/**
 * Every published thread is prerendered; one published after the build
 * renders on its first request and is cached (see lib/ask/pages/load).
 */
export const dynamicParams = true;

export const generateStaticParams = questionStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/almanac/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

/**
 * One letter laid open on the desk: the register's entry for it in the
 * margin (its number, when it came, the moon that night, the replies), the
 * letter and its answers on a sheet, and a postmark with the epoch.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/almanac/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = letterLabel(questions.length - (index === -1 ? 0 : index));
  const received = new Date(question.submittedAt);
  const dated = Number.isFinite(received.getTime());
  const from =
    question.by === "owner" ? site.name : visitorName(question.authorName);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
          <RunningHead href="/ask" part={`Correspondence · ${label}`} />
          <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-12">
            <aside
              aria-label="The register's entry"
              className="min-w-0 lg:col-span-3"
            >
              <dl className="grid grid-cols-[6rem_minmax(0,1fr)] border-t border-ink figures lg:grid-cols-1">
                <dt className="border-b border-line py-1.5 caps lg:border-0 lg:pb-0">
                  Entry
                </dt>
                <dd className="border-b border-line py-1.5 lg:pt-0">{label}</dd>
                <dt className="border-b border-line py-1.5 caps lg:border-0 lg:pb-0">
                  From
                </dt>
                <dd className="border-b border-line py-1.5 lg:pt-0">{from}</dd>
                <dt className="border-b border-line py-1.5 caps lg:border-0 lg:pb-0">
                  Received
                </dt>
                <dd className="border-b border-line py-1.5 lg:pt-0">
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
                {dated ? (
                  <>
                    <dt className="border-b border-line py-1.5 caps lg:border-0 lg:pb-0">
                      Moon
                    </dt>
                    <dd className="flex items-center gap-2 border-b border-line py-1.5 lg:pt-0">
                      <MoonGlyph date={received} className="size-4" />
                      {phaseName(moonPhase(received))}
                    </dd>
                  </>
                ) : null}
                <dt className="border-b border-line py-1.5 caps lg:border-0 lg:pb-0">
                  Replies
                </dt>
                <dd className="border-b border-line py-1.5 lg:pt-0">
                  {repliesLabel(question.replies.length)}
                </dd>
              </dl>
            </aside>

            <article className="relative min-w-0 lg:col-span-9">
              {dated ? (
                <div
                  aria-hidden
                  className="postmark pointer-events-none absolute -top-4 right-2 grid size-28 place-content-center rounded-full border-2 border-accent text-center text-accent max-sm:hidden"
                >
                  <span className="caps text-accent">Received</span>
                  <span className="mono">{epoch(received)}</span>
                </div>
              ) : null}
              <h1 className="max-w-[18ch] text-title">
                {question.by === "owner" ? (
                  <>
                    A note from <em>{site.name}</em>
                  </>
                ) : (
                  <>
                    A letter from <em>{from}</em>
                  </>
                )}
              </h1>
              <div className="sheet mt-8 px-4 py-6 sm:px-8 sm:py-9">
                <Thread thread={question} label={label} standalone />
              </div>
              <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-4">
                <Link href="/ask" className={actionLinkClass}>
                  ← The register of letters
                </Link>
                <Link href="/ask#start" className={actionLinkClass}>
                  Write another letter
                </Link>
              </footer>
            </article>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
