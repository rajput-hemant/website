import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryMark } from "@/flavors/survey/components/ask/benchmark-disc";
import { ChatThread } from "@/flavors/survey/components/ask/chat-thread";
import { entryLabel } from "@/flavors/survey/components/ask/entry-number";
import { GroundBand } from "@/flavors/survey/components/sheet/ground-band";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { getRelief } from "@/flavors/survey/lib/sheet";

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
 * Every published entry is prerendered; one published after the build
 * renders on its first request and is then cached as a static page.
 */
export const dynamicParams = true;

export const generateStaticParams = questionStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/survey/ask/[slug]">): Promise<Metadata> {
  return questionMetadata((await params).slug);
}

const repliesLabel = (count: number) =>
  count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`;

export default async function QuestionPage({
  params,
}: PageProps<"/f/survey/ask/[slug]">) {
  const site = await getSiteIdentity();
  const question = await findPublishedQuestion((await params).slug);
  if (!question) notFound();

  const [questions, relief] = await Promise.all([
    getAllPublishedQuestions(),
    getRelief(),
  ]);
  const index = questions.findIndex((entry) => entry.slug === question.slug);
  const number = questions.length - (index === -1 ? 0 : index);
  const label = entryLabel(number);

  return (
    <Page>
      <OwnerProvider>
        <SheetHead
          current="/ask"
          place={label}
          mark={<EntryMark />}
          title={
            question.by === "owner"
              ? `A note from ${site.handle}`
              : `A conversation with ${visitorName(question.authorName)}`
          }
          facts={[
            {
              label: "Written",
              value: (
                <time dateTime={question.submittedAt}>
                  {formatTimestamp(question.submittedAt)}
                </time>
              ),
            },
            { label: "Replies", value: repliesLabel(question.replies.length) },
          ]}
        />
        <Container className="mt-8">
          <GroundBand
            relief={relief}
            route="entry"
            target={String(number)}
            notebook={{ count: questions.length, entry: number }}
            caption="The notebook's cairn, on the current summit"
          />
        </Container>
        <Container className="mt-12 max-w-[64rem]">
          <ChatThread thread={question} label={label} standalone />
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t-[1.5px] border-rule-strong pt-6">
            <Link
              href="/ask"
              className="inline-flex min-h-11 items-center gap-2 font-medium underline decoration-contour underline-offset-[0.35em]"
            >
              <span aria-hidden>←</span> The whole notebook
            </Link>
            <Link
              href="/ask#start"
              className="inline-flex min-h-11 items-center font-medium underline decoration-contour underline-offset-[0.35em]"
            >
              Ask something else
            </Link>
          </footer>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
