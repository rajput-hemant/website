import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/herbarium/components/ask/feed";
import { Pagination } from "@/flavors/herbarium/components/ask/pagination";
import { Page } from "@/flavors/herbarium/components/site/page";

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
}: PageProps<"/f/herbarium/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

/**
 * An older box from the correspondence shelf: the box's end label stands
 * beside its letters (sticky on a wide screen), naming which letters it
 * holds and where the other boxes are.
 */
export default async function AskListPage({
  params,
}: PageProps<"/f/herbarium/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);
  const newest = total - (page - 1) * ASK_PAGE_SIZE;
  const oldest = Math.max(1, newest - items.length + 1);

  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[84rem] gap-x-12 gap-y-10 px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)] lg:grid-cols-12">
          <header className="lg:col-span-4">
            <div className="lg:sticky lg:top-6">
              <div className="box-front">
                <p className="label">Correspondence shelf</p>
                <h1 className="box-front__title">
                  Box <span className="figures">{page}</span>
                  <span className="text-faint"> of {pageCount}</span>
                </h1>
                <p className="box-front__range figures">
                  Letters {String(newest).padStart(3, "0")} to{" "}
                  {String(oldest).padStart(3, "0")}
                </p>
              </div>
              <p className="mt-5 text-soft">
                Older letters, latest activity first. Something to say?{" "}
                <Link
                  href="/ask#start"
                  className="underline decoration-accent underline-offset-[0.2em]"
                >
                  Write a letter
                </Link>
                .
              </p>
            </div>
          </header>
          <section
            aria-label={`Letters in box ${page}`}
            className="lg:col-span-8"
          >
            <Feed threads={items} startNumber={newest} />
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
