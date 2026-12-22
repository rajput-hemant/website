import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestLabel } from "@/flavors/ebru/components/ask/labels";
import { Thread } from "@/flavors/ebru/components/ask/thread";
import { Endpaper } from "@/flavors/ebru/components/book/endpaper";
import { Page } from "@/flavors/ebru/components/site/page";
import { actionLinkClass } from "@/flavors/ebru/components/ui/link-class";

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
}: PageProps<"/f/ebru/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/ebru/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = requestLabel(questions.length - (index === -1 ? 0 : index));

  return (
    <Page>
      <OwnerProvider>
        <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
          <article
            aria-labelledby="letter-heading"
            className="eb-letter mx-auto max-w-[56rem]"
          >
            <Endpaper binding="ask" className="eb-letterhead" />
            <p className="label">
              Correspondence · {label} ·{" "}
              <time dateTime={question.submittedAt}>
                {formatTimestamp(question.submittedAt)}
              </time>{" "}
              · {repliesLabel(question.replies.length)}
            </p>
            <h1 id="letter-heading" className="mt-3 text-h2">
              {question.by === "owner"
                ? `A note from ${site.handle}`
                : `A question from ${visitorName(question.authorName)}`}
            </h1>
            <div className="mt-8 border-t border-line-strong pt-8">
              <Thread thread={question} label={label} standalone />
            </div>
          </article>
          <footer className="mx-auto mt-12 flex max-w-[56rem] flex-wrap items-center justify-between gap-4">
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
