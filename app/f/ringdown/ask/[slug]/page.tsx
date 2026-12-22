import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestLabel } from "@/flavors/ringdown/components/ask/labels";
import { LetterBook } from "@/flavors/ringdown/components/ask/letter-book";
import { Thread } from "@/flavors/ringdown/components/ask/thread";
import { Page } from "@/flavors/ringdown/components/site/page";
import { actionLinkClass } from "@/flavors/ringdown/components/ui/link-class";

import { visitorName } from "@/lib/ask/format";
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
}: PageProps<"/f/ringdown/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/ringdown/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = requestLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <LetterBook
          part={`Correspondence · ${label}`}
          title={
            question.by === "owner"
              ? `A note from ${site.name}`
              : `A question from ${visitorName(question.authorName)}`
          }
          spine={
            <dl className="rd-letters-facts">
              <div>
                <dt className="label">Asked</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt className="label">Replies</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </div>
            </dl>
          }
        >
          <Thread thread={question} label={label} standalone />
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
            <Link href="/ask" className={actionLinkClass}>
              ← The whole letter book
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Write another letter
            </Link>
          </footer>
        </LetterBook>
      </OwnerProvider>
    </Page>
  );
}
