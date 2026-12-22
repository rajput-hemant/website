import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  entryLabel,
  visitorName,
} from "@/flavors/enfilade/components/ask/labels";
import { Thread } from "@/flavors/enfilade/components/ask/thread";
import { actionLinkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { Page } from "@/flavors/enfilade/components/site/page";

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
}: PageProps<"/f/enfilade/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

/**
 * One entry, taken out of the book: a comment card pinned to the board by
 * the visitor book, the visitor's words on the card and every reply
 * beneath, with the entry's number and date on the card's edge.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/enfilade/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = entryLabel(questions.length - (index === -1 ? 0 : index));
  const from =
    question.by === "owner"
      ? `A note from ${site.name}`
      : `A question from ${visitorName(question.authorName)}`;

  return (
    <Page>
      <OwnerProvider>
        <div className="comment-board mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(2rem,1rem+3vw,4.5rem)] pb-section">
          <nav aria-label="Visitor book" className="smallcaps">
            <Link href="/ask" className="fine:hover:text-ink">
              The visitor book
            </Link>{" "}
            <span aria-hidden>/</span> {label}
          </nav>
          <article
            aria-labelledby="card-heading"
            className="comment-card mx-auto mt-10 max-w-[56rem]"
          >
            <header className="grid gap-4 border-b border-dashed border-line-strong pb-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <p className="smallcaps">Comment card · {label}</p>
                <h1
                  id="card-heading"
                  className="mt-3 font-display text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.02]"
                >
                  {from}
                </h1>
              </div>
              <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:text-right">
                <dt className="smallcaps">Written</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
                <dt className="smallcaps">Replies</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </dl>
            </header>
            <div className="pt-6">
              <Thread thread={question} label={label} standalone />
            </div>
          </article>
          <footer className="mx-auto mt-12 flex max-w-[56rem] flex-wrap items-center justify-between gap-4">
            <Link href="/ask" className={actionLinkClass}>
              ← Back to the book
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Write another entry
            </Link>
          </footer>
        </div>
      </OwnerProvider>
    </Page>
  );
}
