import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/ringdown/components/ask/feed";
import { LetterBook } from "@/flavors/ringdown/components/ask/letter-book";
import { Pagination } from "@/flavors/ringdown/components/ask/pagination";
import { Page } from "@/flavors/ringdown/components/site/page";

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
}: PageProps<"/f/ringdown/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/ringdown/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <LetterBook
          part={`Correspondence · Leaf ${page} of ${pageCount}`}
          title="Earlier letters"
          spine={
            <p className="rd-letters-lede">
              Older threads, latest activity first. Something to say?{" "}
              <Link href="/ask" className="rd-letters-link">
                Write a letter
              </Link>
              .
            </p>
          }
        >
          <Feed
            threads={items}
            startNumber={total - (page - 1) * ASK_PAGE_SIZE}
          />
          <Pagination page={page} pageCount={pageCount} className="mt-10" />
        </LetterBook>
      </OwnerProvider>
    </Page>
  );
}
