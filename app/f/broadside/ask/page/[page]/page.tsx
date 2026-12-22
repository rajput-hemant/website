import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/broadside/components/ask/feed";
import { Pagination } from "@/flavors/broadside/components/ask/pagination";
import { Page } from "@/flavors/broadside/components/site/page";
import { SheetHead } from "@/flavors/broadside/components/site/sheet-head";
import { Container } from "@/flavors/broadside/components/ui/container";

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
}: PageProps<"/f/broadside/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/broadside/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <Container>
          <SheetHead
            folio="Sheet 06 · Letters to the page"
            title="Earlier letters"
            lede={
              <>
                Older threads, latest activity first. Something to say?{" "}
                <Link
                  href="/ask"
                  className="underline decoration-signal-ink underline-offset-[0.2em]"
                >
                  Ask a question
                </Link>
                .
              </>
            }
            facts={[`Page ${page} of ${pageCount}`]}
          />
        </Container>
        <Container className="mt-12">
          <Feed
            threads={items}
            startNumber={total - (page - 1) * ASK_PAGE_SIZE}
          />
          <Pagination page={page} pageCount={pageCount} className="mt-10" />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
