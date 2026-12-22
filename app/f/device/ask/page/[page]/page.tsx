import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/device/components/ask/feed";
import {
  PageKeys,
  Pagination,
} from "@/flavors/device/components/ask/pagination";
import { Page } from "@/flavors/device/components/site/page";
import { pad2 } from "@/flavors/device/lib/product";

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
}: PageProps<"/f/device/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * The archive: earlier tickets, one page of the log at a time. A rail
 * holds the page keypad and the range of ticket numbers on this page; the
 * tickets run beside it.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/device/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const first = total - (page - 1) * ASK_PAGE_SIZE;
  const last = Math.max(1, first - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid max-w-[96rem] gap-x-12 gap-y-10 px-gutter pt-6 pb-section lg:grid-cols-12 lg:pt-8">
          <aside
            aria-labelledby="page-title"
            className="lg:sticky lg:top-6 lg:col-span-3 lg:self-start"
          >
            <p className="flex items-center justify-between border-b border-line-strong pb-2 label">
              <span className="flex items-center gap-3">
                <span className="figure text-ink">06</span> Support log
              </span>
              <span>Archive</span>
            </p>
            <h1
              id="page-title"
              className="mt-5 text-title leading-none tracking-[-0.04em] narrow"
            >
              Earlier tickets
            </h1>
            <p className="mt-6 flex items-baseline gap-3">
              <span className="figure text-[3.5rem] leading-[0.8] tracking-[-0.05em]">
                {pad2(page)}
              </span>
              <span className="label">of {pad2(pageCount)} pages</span>
            </p>
            <p className="mt-3 text-sm text-soft">
              Tickets {pad2(first)} to {pad2(last)}, latest activity first.
              Something to ask?{" "}
              <Link
                href="/ask#start"
                className="underline decoration-signal underline-offset-[0.2em]"
              >
                File a ticket
              </Link>
              .
            </p>
            <PageKeys page={page} pageCount={pageCount} className="mt-6" />
          </aside>
          <section
            aria-label={`Tickets ${first} to ${last}`}
            className="min-w-0 lg:col-span-8 lg:col-start-5"
          >
            <Feed threads={items} startNumber={first} />
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
