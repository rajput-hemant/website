import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ticketLabel,
  visitorName,
} from "@/flavors/device/components/ask/labels";
import { Thread } from "@/flavors/device/components/ask/thread";
import { Page } from "@/flavors/device/components/site/page";
import { actionLinkClass } from "@/flavors/device/components/ui/link-class";

import { questionMetadata, questionStaticParams } from "@/lib/ask/pages/load";
import { getSiteIdentity } from "@/lib/data";
import { formatTimestamp } from "@/lib/format";
import {
  findPublishedQuestion,
  getAllPublishedQuestions,
} from "@/lib/markdown/questions";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

/**
 * Every published ticket is prerendered; one published after the build
 * renders on its first request and is cached (see lib/ask/pages/load).
 */
export const dynamicParams = true;

export const generateStaticParams = questionStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/device/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "None yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/device/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const questions = await getAllPublishedQuestions();
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const label = ticketLabel(questions.length - (index === -1 ? 0 : index));
  const answered = question.replies.some((reply) => reply.by === "owner");

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto max-w-[96rem] px-gutter pt-6 pb-section lg:pt-8">
          <p className="flex items-center justify-between border-b border-line-strong label">
            <Link
              href="/ask"
              className="inline-flex min-h-11 items-center gap-2 fine:hover:text-ink"
            >
              <span aria-hidden>←</span> Support log
            </Link>
            <span className="figure">{label}</span>
          </p>
          <article
            aria-labelledby="page-title"
            className="ticket-print module mx-auto mt-10 max-w-[46rem] rounded-[4px] px-5 pt-8 pb-10 sm:px-10"
          >
            <header className="grid gap-x-6 gap-y-4 border-b-2 border-ink pb-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <p className="label">Service ticket</p>
                <h1 id="page-title" className="mt-2 text-h2 leading-tight">
                  {question.by === "owner"
                    ? `A note from ${site.name}`
                    : `A question from ${visitorName(question.authorName)}`}
                </h1>
              </div>
              <p
                aria-hidden
                className="figure text-[clamp(2.5rem,1.5rem+4vw,4rem)] leading-[0.8] tracking-[-0.05em]"
              >
                {label.replace(/^\D+/, "")}
              </p>
            </header>
            <dl className="grid grid-cols-2 border-b border-line font-mono text-[0.8125rem] sm:grid-cols-3">
              <div className="grid gap-1 py-3">
                <dt className="text-faint uppercase">Filed</dt>
                <dd>
                  <time dateTime={question.submittedAt}>
                    {formatTimestamp(question.submittedAt)}
                  </time>
                </dd>
              </div>
              <div className="grid gap-1 py-3">
                <dt className="text-faint uppercase">Replies</dt>
                <dd>{repliesLabel(question.replies.length)}</dd>
              </div>
              <div className="grid gap-1 py-3">
                <dt className="text-faint uppercase">Status</dt>
                <dd className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="led"
                    data-on={answered ? "" : undefined}
                  />
                  {answered ? "Answered" : "Open"}
                </dd>
              </div>
            </dl>
            <div className="mt-8">
              <Thread thread={question} label={label} standalone />
            </div>
          </article>
          <footer className="mx-auto mt-8 flex max-w-[46rem] flex-wrap items-center justify-between gap-4">
            <Link href="/ask" className={actionLinkClass}>
              The support log
            </Link>
            <Link href="/ask#start" className={actionLinkClass}>
              File another ticket
            </Link>
          </footer>
        </div>
      </OwnerProvider>
    </Page>
  );
}
