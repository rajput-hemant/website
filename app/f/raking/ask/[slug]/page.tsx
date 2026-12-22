import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestLabel } from "@/flavors/raking/components/ask/labels";
import { Thread } from "@/flavors/raking/components/ask/thread";
import { Page } from "@/flavors/raking/components/site/page";
import { actionLinkClass } from "@/flavors/raking/components/ui/link-class";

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
}: PageProps<"/f/raking/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/raking/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = requestLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <header className="rl-room-head">
          <div className="min-w-0">
            <p className="label">{label}</p>
            <h1 className="mt-6 text-h2">
              {question.by === "owner"
                ? `A note from ${site.name}`
                : `A question from ${visitorName(question.authorName)}`}
            </h1>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="label">Asked</dt>
              <dd className="mt-1">
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              </dd>
            </div>
            <div>
              <dt className="label">Replies</dt>
              <dd className="mt-1">{repliesLabel(question.replies.length)}</dd>
            </div>
          </dl>
        </header>
        <div className="mt-12 max-w-[68rem] px-gutter">
          <div className="border-t border-line-strong pt-8">
            <Thread thread={question} label={label} standalone />
          </div>
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
            <Link href="/ask" className={actionLinkClass}>
              ← All correspondence
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Ask another question
            </Link>
          </footer>
        </div>
      </OwnerProvider>
    </Page>
  );
}
