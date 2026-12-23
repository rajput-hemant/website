import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  enquiryLabel,
  visitorName,
} from "@/flavors/kiln/components/ask/labels";
import { Thread } from "@/flavors/kiln/components/ask/thread";
import { Page } from "@/flavors/kiln/components/site/page";
import { actionLinkClass } from "@/flavors/kiln/components/ui/link-class";

import { questionMetadata, questionStaticParams } from "@/lib/ask/pages/load";
import { getSiteIdentity } from "@/lib/data";
import { formatDate, formatTimestamp } from "@/lib/format";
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
}: PageProps<"/f/kiln/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

/**
 * One entry as correspondence: a card with its postmark (the date it was
 * written), who wrote it and to whom, and the letters back and forth
 * beneath it, then the way back to the book.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/kiln/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = enquiryLabel(questions.length - (index === -1 ? 0 : index));
  const from =
    question.by === "owner" ? site.name : visitorName(question.authorName);

  return (
    <Page>
      <OwnerProvider>
        <article
          aria-labelledby="card-heading"
          className="mx-auto w-full max-w-[64rem] px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)]"
        >
          <header className="postcard-head">
            <div>
              <p className="label">
                Kiln Book <span aria-hidden>·</span> the visitors&apos; book,{" "}
                {label}
              </p>
              <h1 id="card-heading" className="mt-3 text-h2">
                {question.by === "owner" ? (
                  <>
                    A note from <em>{from}</em>
                  </>
                ) : (
                  <>
                    A question from <em>{from}</em>
                  </>
                )}
              </h1>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="label">Written</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
                <dt className="label">To</dt>
                <dd>{question.by === "owner" ? "Visitors" : site.name}</dd>
                <dt className="label">Replies</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </dl>
            </div>
            <p aria-hidden className="postmark">
              <span className="label">Kiln Book</span>
              <span className="font-display text-[1.125rem] leading-tight">
                {formatDate(question.submittedAt)}
              </span>
              <span className="label">{label}</span>
            </p>
          </header>
          <div className="postcard mt-6 px-4 py-6 sm:px-8 sm:py-8">
            <Thread thread={question} label={label} standalone />
          </div>
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
            <Link href="/ask" className={actionLinkClass}>
              Back to the book
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Write another entry
            </Link>
          </footer>
        </article>
      </OwnerProvider>
    </Page>
  );
}
