import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/kiln/components/ask/feed";
import { Pagination } from "@/flavors/kiln/components/ask/pagination";
import { Page } from "@/flavors/kiln/components/site/page";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";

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
}: PageProps<"/f/kiln/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * An earlier leaf of the visitors' book: a running head with the leaf
 * number set large in the margin, the entries on ruled paper, and the
 * leaves to turn to at its foot.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/kiln/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const first = total - (page - 1) * ASK_PAGE_SIZE;
  const last = Math.max(1, first - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[84rem] gap-x-12 gap-y-6 px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)] lg:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <p aria-hidden className="leaf-number">
              {page}
            </p>
            <p className="label">
              Leaf {page} of {pageCount}
            </p>
          </div>
          <div className="min-w-0">
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line-strong pb-3">
              <h1 className="text-h2">
                The visitors&apos; book, <em>leaf {page}</em>
              </h1>
              <p className="label figures">
                Entries {first} to {last}
              </p>
            </header>
            <p className="mt-3 text-soft">
              Older entries, latest activity first. Something to add?{" "}
              <Link href="/ask#start" className={`text-ink ${linkClass}`}>
                Write in the book
              </Link>
              .
            </p>
            <div className="leaf mt-8">
              <Feed threads={items} startNumber={first} />
            </div>
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
