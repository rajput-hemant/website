import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/enfilade/components/ask/feed";
import { Pagination } from "@/flavors/enfilade/components/ask/pagination";
import { Page } from "@/flavors/enfilade/components/site/page";
import { roman } from "@/flavors/enfilade/lib/gallery";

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
}: PageProps<"/f/enfilade/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * The visitor book turned back to an earlier opening: no pen here, only
 * the entries, run across both pages in order with their folios, and the
 * page corners to turn by.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/enfilade/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const start = total - (page - 1) * ASK_PAGE_SIZE;
  const half = Math.ceil(items.length / 2);
  const leaves = [items.slice(0, half), items.slice(half)];

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto flex w-full max-w-[100rem] flex-wrap items-end justify-between gap-x-8 gap-y-3 px-gutter pt-[clamp(2rem,1rem+3vw,4.5rem)]">
          <div>
            <p className="smallcaps">
              The visitor book <span aria-hidden>·</span> opening {page} of{" "}
              {pageCount}
            </p>
            <h1 className="mt-4 text-h2">Earlier entries</h1>
          </div>
          <p className="text-soft">
            Older threads, latest activity first.{" "}
            <Link
              href="/ask#start"
              className="underline decoration-patina underline-offset-[0.2em]"
            >
              Back to today&rsquo;s page to write
            </Link>
            .
          </p>
        </div>
        <div className="book mx-auto mt-6 grid w-[calc(100%-2*var(--spacing-gutter))] max-w-[96rem] lg:grid-cols-2">
          {leaves.map((leaf, i) => (
            <section
              key={i}
              aria-label={`Page ${roman(page * 2 - 1 + i)}`}
              className="book-page p-[clamp(1.25rem,0.6rem+3vw,4rem)]"
            >
              {leaf.length > 0 ? (
                <Feed
                  threads={leaf}
                  startNumber={start - (i === 0 ? 0 : half)}
                />
              ) : (
                <p className="py-12 text-center font-display text-[1.5rem] text-faint">
                  The rest of this page is blank.
                </p>
              )}
              <p aria-hidden className="book-folio">
                {roman(page * 2 - 1 + i).toLowerCase()}
              </p>
            </section>
          ))}
        </div>
        <div className="mx-auto w-[calc(100%-2*var(--spacing-gutter))] max-w-[96rem]">
          <Pagination page={page} pageCount={pageCount} className="mt-6" />
        </div>
      </OwnerProvider>
    </Page>
  );
}
