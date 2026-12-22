import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/raking/components/ask/feed";
import { Pagination } from "@/flavors/raking/components/ask/pagination";
import { Page } from "@/flavors/raking/components/site/page";

import {
  askListMetadata,
  askListStaticParams,
  loadAskList,
  resolveAskPage,
} from "@/lib/ask/pages/load";
import { ASK_PAGE_SIZE } from "@/lib/ask/pages/pagination";
import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

/** Pages 2..N are prerendered; a page that appears later renders on first request. */
export const dynamicParams = true;

export function generateStaticParams() {
  return askListStaticParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/f/raking/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/raking/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <header className="rl-room-head">
          <div className="min-w-0">
            <p className="label figures">
              Correspondence · page {page} of {pageCount}
            </p>
            <h1 className="mt-6 text-title">Earlier questions</h1>
          </div>
          <p className="max-w-[38ch] text-lead text-soft">
            Older threads, latest activity first. Something to say?{" "}
            <Link
              href="/ask"
              className="underline decoration-accent underline-offset-[0.2em]"
            >
              Ask a question
            </Link>
            .
          </p>
        </header>
        <div className="mt-12 px-gutter">
          <Feed
            threads={items}
            startNumber={total - (page - 1) * ASK_PAGE_SIZE}
          />
          <Pagination page={page} pageCount={pageCount} className="mt-10" />
        </div>
      </OwnerProvider>
    </Page>
  );
}
