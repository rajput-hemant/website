import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { questionLabel } from "@/flavors/lens/components/ask/labels";
import { MessageBody } from "@/flavors/lens/components/ask/message-body";
import { MessageMenu } from "@/flavors/lens/components/ask/message-menu";
import { Thread } from "@/flavors/lens/components/ask/thread";
import { Page } from "@/flavors/lens/components/site/page";
import { actionLinkClass } from "@/flavors/lens/components/ui/link-class";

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
}: PageProps<"/f/lens/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

/**
 * One question under the eyepiece: who asked and when, set in the round
 * field with its reticle, then the thread in full beneath it.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/lens/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = questionLabel(questions.length - (index === -1 ? 0 : index));
  const who =
    question.by === "owner" ? site.name : visitorName(question.authorName);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto max-w-[100rem] px-gutter pt-[clamp(2rem,1rem+3vw,4rem)]">
          <div className="eyepiece">
            <div className="text-center">
              <p className="micro">
                <span className="text-ink">{label}</span> ·{" "}
                {repliesLabel(question.replies.length)}
              </p>
              <h1 className="mt-3 text-sm font-normal tracking-normal text-soft">
                {question.by === "owner"
                  ? `A note from ${who}`
                  : `A question from ${who}`}
                ,{" "}
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              </h1>
              <MessageBody className="mt-6 text-[clamp(1.375rem,1rem+1.4vw,2.25rem)] leading-[1.22] font-light tracking-[-0.02em] text-ink">
                {question.body}
              </MessageBody>
              {question.by === "visitor" ? (
                <div className="mt-4 flex justify-center">
                  <MessageMenu
                    slug={question.slug}
                    target="thread"
                    label={`question from ${who}`}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-[48rem] px-gutter">
          <h2 className="micro">
            <span className="text-ink">Readings</span> · the thread
          </h2>
          <Thread thread={question} standalone opening={false} />
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <Link href="/ask" className={actionLinkClass}>
              <span aria-hidden>←</span> Every question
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
