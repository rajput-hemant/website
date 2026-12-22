import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/ebru/components/ask/feed";
import { Pagination } from "@/flavors/ebru/components/ask/pagination";
import { Page } from "@/flavors/ebru/components/site/page";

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
}: PageProps<"/f/ebru/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/ebru/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
            <div>
              <p className="label">Correspondence · the letter file</p>
              <h1 className="mt-3 text-title">Earlier questions</h1>
              <p className="mt-3 max-w-[48ch] text-soft">
                Older threads, latest activity first. Something to say?{" "}
                <Link
                  href="/ask"
                  className="underline decoration-accent underline-offset-[0.2em]"
                >
                  Ask a question
                </Link>
                .
              </p>
            </div>
            <p className="label">
              Bundle {page} of {pageCount}
            </p>
          </header>
          <div className="mt-10">
            <Feed
              threads={items}
              startNumber={total - (page - 1) * ASK_PAGE_SIZE}
            />
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
