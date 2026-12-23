import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/almanac/components/ask/feed";
import { Pagination } from "@/flavors/almanac/components/ask/pagination";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { pad2, roman } from "@/flavors/almanac/lib/almanac";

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
}: PageProps<"/f/almanac/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * A later folio of the register, set as a bound volume's page: the folio's
 * Roman number large in the margin with the letters it holds, and the
 * register's folios to turn to above and below.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/almanac/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const first = total - (page - 1) * ASK_PAGE_SIZE;
  const last = Math.max(1, first - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
          <RunningHead
            href="/ask"
            part="Correspondence · the register"
            folio={`Folio ${roman(page)} of ${roman(pageCount)}`}
          />
          <Pagination page={page} pageCount={pageCount} className="mt-6" />
          <div className="mt-10 grid gap-x-14 gap-y-8 lg:grid-cols-12">
            <header className="min-w-0 lg:sticky lg:top-6 lg:col-span-3 lg:self-start">
              <p
                aria-hidden
                className="italic-serif text-[clamp(5rem,3rem+8vw,10rem)] leading-[0.85] text-accent"
              >
                {roman(page)}
              </p>
              <h1 className="mt-4 text-h2">Earlier letters</h1>
              <p className="mt-3 caps">
                Folio {page} of {pageCount} · letters{" "}
                <span className="figures">
                  {pad2(first)} to {pad2(last)}
                </span>
              </p>
              <p className="mt-4 text-soft">
                Older threads, latest activity first. Something to say?
              </p>
              <Link href="/ask#start" className={actionLinkClass}>
                Write a letter
              </Link>
            </header>
            <section
              aria-label={`Letters on folio ${page}`}
              className="min-w-0 lg:col-span-9"
            >
              <Feed threads={items} startNumber={first} />
            </section>
          </div>
          <Pagination
            page={page}
            pageCount={pageCount}
            label="Folios of the register, foot of the page"
            className="mt-12"
          />
        </div>
      </OwnerProvider>
    </Page>
  );
}
