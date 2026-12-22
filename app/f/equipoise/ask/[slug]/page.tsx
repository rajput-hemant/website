import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Correspondence } from "@/flavors/equipoise/components/ask/correspondence";
import { requestLabel } from "@/flavors/equipoise/components/ask/labels";
import { Thread } from "@/flavors/equipoise/components/ask/thread";
import { Page } from "@/flavors/equipoise/components/site/page";
import { actionLinkClass } from "@/flavors/equipoise/components/ui/link-class";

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
}: PageProps<"/f/equipoise/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/equipoise/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = requestLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <Correspondence
          part={label}
          title={
            question.by === "owner"
              ? `A note from ${site.name}`
              : `A question from ${visitorName(question.authorName)}`
          }
          aside={
            <dl className="mt-8 grid grid-cols-[6rem_1fr] gap-y-2 border-t border-line-strong pt-4 text-sm">
              <dt className="pt-0.5 label">Asked</dt>
              <dd>
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              </dd>
              <dt className="pt-0.5 label">Replies</dt>
              <dd>{repliesLabel(question.replies.length)}</dd>
            </dl>
          }
        >
          <div className="eq-paper eq-letterpaper px-4 py-6 sm:px-8 sm:py-9">
            <Thread thread={question} label={label} standalone />
          </div>
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
            <Link href="/ask" className={actionLinkClass}>
              ← All correspondence
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Ask another question
            </Link>
          </footer>
        </Correspondence>
      </OwnerProvider>
    </Page>
  );
}
