import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  letterLabel,
  visitorName,
} from "@/flavors/herbarium/components/ask/labels";
import { Thread } from "@/flavors/herbarium/components/ask/thread";
import { Page } from "@/flavors/herbarium/components/site/page";
import { actionLinkClass } from "@/flavors/herbarium/components/ui/link-class";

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
}: PageProps<"/f/herbarium/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

/**
 * One letter, opened out: the envelope's face on the left (the sender, the
 * postmark with the date, the letter number and the replies filed with it),
 * the letter and its replies on a sheet beside it.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/herbarium/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = letterLabel(questions.length - (index === -1 ? 0 : index));
  const sender =
    question.by === "owner" ? site.name : visitorName(question.authorName);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[84rem] gap-x-12 gap-y-8 px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)] lg:grid-cols-12">
          <header className="lg:col-span-4">
            <div className="envelope lg:sticky lg:top-6">
              <p className="envelope__postmark" aria-hidden>
                <span>Herb. {site.initials}</span>
                <span>{label.replace("Letter ", "No. ")}</span>
              </p>
              <p className="label">{label}</p>
              <h1 className="mt-3 text-h2">
                {question.by === "owner" ? "A note from " : "A letter from "}
                <em>{sender}</em>
              </h1>
              <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                <dt className="label leading-[1.6]">Posted</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
                <dt className="label leading-[1.6]">Filed with</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </dl>
            </div>
          </header>
          <div className="min-w-0 lg:col-span-8">
            <div className="letter-sheet">
              <Thread thread={question} label={label} standalone />
            </div>
            <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-strong pt-5">
              <Link href="/ask" className={actionLinkClass}>
                ← All correspondence
              </Link>
              <Link href="/ask#start" className={actionLinkClass}>
                Write another letter
              </Link>
            </footer>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
