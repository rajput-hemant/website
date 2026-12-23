import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskHead } from "@/flavors/fiducial/components/ask/ask-head";
import { requestLabel } from "@/flavors/fiducial/components/ask/labels";
import { Thread } from "@/flavors/fiducial/components/ask/thread";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { actionLinkClass } from "@/flavors/fiducial/components/ui/link-class";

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
}: PageProps<"/f/fiducial/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/fiducial/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = requestLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <AskHead
          part={label}
          number="On the board"
          title={
            question.by === "owner"
              ? `A note from ${site.name}`
              : `A question from ${visitorName(question.authorName)}`
          }
          aside={
            <dl className="fd-window-figures">
              <div>
                <dt>Asked</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Replies</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </div>
            </dl>
          }
        />
        <Container className="mt-12 max-w-[64rem]">
          <div className="fd-slip fd-slip-open">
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
        </Container>
      </OwnerProvider>
    </Page>
  );
}
