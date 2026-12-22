import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/lens/components/ask/feed";
import { Pagination } from "@/flavors/lens/components/ask/pagination";
import { Page } from "@/flavors/lens/components/site/page";
import { linkClass } from "@/flavors/lens/components/ui/link-class";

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
}: PageProps<"/f/lens/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * Earlier questions: the filter wheel is the page's head, turned to this
 * page, with the numbers it holds beside it; then the threads.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/lens/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const first = total - (page - 1) * ASK_PAGE_SIZE;
  const last = Math.max(1, first - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <header className="mx-auto grid max-w-[100rem] items-center gap-x-16 gap-y-10 px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)] lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="micro">
              <span className="text-ink">Plate 06</span> · Filter {page} of{" "}
              {pageCount}
            </p>
            <h1 className="mt-5 -ml-[0.05em] text-title">Earlier questions</h1>
            <p className="mt-5 max-w-[44ch] text-soft">
              Questions {String(first).padStart(3, "0")} to{" "}
              {String(last).padStart(3, "0")}, latest activity first. Something
              to say?{" "}
              <Link href="/ask#start" className={linkClass}>
                Ask a question
              </Link>
              .
            </p>
          </div>
          <Pagination page={page} pageCount={pageCount} size="large" />
        </header>
        <section
          aria-label={`Questions ${first} to ${last}`}
          className="mx-auto mt-14 max-w-[100rem] px-gutter"
        >
          <Feed threads={items} startNumber={first} />
        </section>
      </OwnerProvider>
    </Page>
  );
}
