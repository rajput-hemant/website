import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/benchlight/components/ask/feed";
import { Pagination } from "@/flavors/benchlight/components/ask/pagination";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";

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
}: PageProps<"/f/benchlight/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/benchlight/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <ShopHead
          line={[
            <Link key="back" href="/ask" className="bn-job-back">
              <span aria-hidden>←</span> The counter
            </Link>,
            `Page ${page} of ${pageCount}`,
          ]}
          title="Earlier questions"
          lede="Older threads, further down the spike, latest activity first."
        />
        <div className="mx-auto mt-12 w-full max-w-[96rem] px-gutter">
          <div className="bn-spike">
            <Feed
              threads={items}
              startNumber={total - (page - 1) * ASK_PAGE_SIZE}
            />
          </div>
          <Pagination page={page} pageCount={pageCount} className="mt-10" />
        </div>
      </OwnerProvider>
    </Page>
  );
}
