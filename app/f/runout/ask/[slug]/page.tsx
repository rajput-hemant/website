import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  letterLabel,
  visitorName,
} from "@/flavors/runout/components/ask/labels";
import { Thread } from "@/flavors/runout/components/ask/thread";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { actionLinkClass } from "@/flavors/runout/components/ui/link-class";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";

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
}: PageProps<"/f/runout/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/runout/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = letterLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          number={6}
          kicker={label}
          title={
            question.by === "owner"
              ? `A note from ${site.handle}`
              : `A letter from ${visitorName(question.authorName)}`
          }
          meta={[
            {
              label: "Asked",
              value: (
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              ),
            },
            { label: "Replies", value: repliesLabel(question.replies.length) },
          ]}
        />
        <Container className="mt-12 max-w-[64rem]">
          <div className="border-t border-line-strong pt-6">
            <Thread thread={question} label={label} standalone />
          </div>
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
            <Link href="/ask" className={actionLinkClass}>
              <span aria-hidden>← </span>Every letter
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              Write another letter
            </Link>
          </footer>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
