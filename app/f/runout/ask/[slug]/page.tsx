import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  letterLabel,
  visitorName,
} from "@/flavors/runout/components/ask/labels";
import { Thread } from "@/flavors/runout/components/ask/thread";
import { Page } from "@/flavors/runout/components/site/page";
import { imprint } from "@/flavors/runout/lib/release";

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

/**
 * One letter, opened on the desk: the envelope's flap and postmark above
 * the sheet, the letter and every answer on it, and the way back to the
 * mailbag below.
 */
export default async function QuestionPage({
  params,
}: PageProps<"/f/runout/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = letterLabel(questions.length - (index === -1 ? 0 : index));
  const from =
    question.by === "owner"
      ? `A note from ${site.name}`
      : `A letter from ${visitorName(question.authorName)}`;

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[52rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
          <div className="envelope">
            <div aria-hidden className="envelope-flap" />
            <div className="postmark" aria-hidden>
              <span>{imprint(site.initials)}</span>
              <span>{label}</span>
            </div>
            <header className="envelope-head">
              <p className="mono">
                <Link href="/ask" className="text-accent">
                  Correspondence
                </Link>{" "}
                / {label}
              </p>
              <h1 className="mt-3 text-h2">{from}</h1>
              <p className="mt-2 mono">
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>{" "}
                · {repliesLabel(question.replies.length)}
              </p>
            </header>
            <div className="envelope-sheet">
              <Thread thread={question} label={label} standalone />
            </div>
          </div>
          <footer className="takes-nav">
            <Link href="/ask" className="mono text-accent">
              <span aria-hidden>←</span> The mailbag
            </Link>
            <Link href="/ask#start" className="mono text-accent">
              Write another letter
            </Link>
          </footer>
        </div>
      </OwnerProvider>
    </Page>
  );
}
