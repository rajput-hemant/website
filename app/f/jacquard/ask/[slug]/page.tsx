import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sampleLabel } from "@/flavors/jacquard/components/ask/labels";
import { Thread } from "@/flavors/jacquard/components/ask/thread";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";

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
}: PageProps<"/f/jacquard/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/jacquard/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = sampleLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <CardHead
          card={7}
          kicker={label}
          title={
            question.by === "owner"
              ? `A note from ${site.handle}`
              : `A question from ${visitorName(question.authorName)}`
          }
          facts={[
            <>
              Pinned{" "}
              <time dateTime={question.submittedAt}>
                {formatTimestamp(question.submittedAt)}
              </time>
            </>,
            repliesLabel(question.replies.length),
          ]}
        />
        <div className="mx-auto mt-12 w-full max-w-[64rem] px-gutter">
          <div className="relative rounded-[3px] bg-panel px-5 pt-7 pb-5 shadow-card sm:px-8">
            <i
              aria-hidden
              className="absolute -top-1.5 left-8 size-3 rounded-full bg-madder shadow-[0_2px_0_rgb(0_0_0/0.25)]"
            />
            <Thread thread={question} label={label} standalone />
          </div>
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-rule-strong pt-5">
            <Link
              href="/ask"
              className="thread-link inline-flex min-h-11 items-center font-medium"
            >
              ← The whole board
            </Link>
            <Link
              href="/ask#start"
              className="thread-link inline-flex min-h-11 items-center text-ink-soft"
            >
              Ask another question
            </Link>
          </footer>
        </div>
      </OwnerProvider>
    </Page>
  );
}
