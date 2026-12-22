import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sampleLabel } from "@/flavors/mission/components/ask/labels";
import { Thread } from "@/flavors/mission/components/ask/thread";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";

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
}: PageProps<"/f/mission/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/mission/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = sampleLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <ManualHead
          section="7.2"
          job={`Capcom · ${label}`}
          title={
            question.by === "owner"
              ? `A note from ${site.handle}`
              : `A question from ${visitorName(question.authorName)}`
          }
          facts={[
            {
              label: "Received",
              value: (
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              ),
            },
            { label: "Replies", value: repliesLabel(question.replies.length) },
            { label: "Loop", value: "Moderated" },
          ]}
        />
        <div className="mx-auto mt-12 grid w-full max-w-[90rem] gap-x-6 gap-y-12 px-gutter md:grid-cols-12">
          <div className="min-w-0 md:col-span-8 md:col-start-3 xl:col-span-7 xl:col-start-3">
            <Thread thread={question} label={label} standalone />
          </div>
          <aside
            aria-label="On the loop"
            className="grid content-start gap-4 border-t-2 border-ink pt-3 md:col-span-2 md:col-start-11 md:row-start-1"
          >
            <p className="label text-ink-soft">Transcript {label}</p>
            <Link
              href="/ask"
              className="rule-link inline-flex min-h-11 items-center font-medium"
            >
              The whole loop
            </Link>
            <Link
              href="/ask#start"
              className="rule-link inline-flex min-h-11 items-center text-ink-soft"
            >
              Open another channel
            </Link>
          </aside>
        </div>
      </OwnerProvider>
    </Page>
  );
}
