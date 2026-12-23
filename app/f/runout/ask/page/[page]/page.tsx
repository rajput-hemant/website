import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/runout/components/ask/feed";
import { Pagination } from "@/flavors/runout/components/ask/pagination";
import { Page } from "@/flavors/runout/components/site/page";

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
}: PageProps<"/f/runout/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * The back issues: older letters filed in numbered boxes. The box tabs run
 * across the top, the open one standing up, and the letters lie two to a
 * row like a drawer of filed mail.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/runout/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const first = total - (page - 1) * ASK_PAGE_SIZE;
  const last = Math.max(1, first - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
          <header className="file-head">
            <p className="mono">
              <Link href="/ask" className="text-accent">
                Correspondence
              </Link>{" "}
              / Back issues
            </p>
            <h1 className="text-title">
              Box {page} <span className="text-soft">of {pageCount}</span>
            </h1>
            <p className="mono">
              Letters {String(first).padStart(3, "0")} to{" "}
              {String(last).padStart(3, "0")}, latest activity first.{" "}
              <Link href="/ask#start" className="text-accent">
                Write a letter
              </Link>
            </p>
          </header>
          <Pagination page={page} pageCount={pageCount} className="file-tabs" />
          <div className="file-box">
            <Feed threads={items} startNumber={first} />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
