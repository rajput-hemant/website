import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/press/components/ask/feed";
import { Pagination } from "@/flavors/press/components/ask/pagination";
import { Block as Container } from "@/flavors/press/components/sheet/block";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";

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
}: PageProps<"/f/press/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/press/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <InnerSheet
          route="ask"
          sheet={7}
          caption="Fig. 2  The press prints the query you point at."
          head={
            <SheetHead
              sheet={7}
              job="Corrections sheet"
              title="Earlier queries"
              lede={
                <>
                  Older threads, latest activity first. Something to say?{" "}
                  <Link
                    href="/ask"
                    className="underline decoration-pink decoration-2 underline-offset-[0.2em]"
                  >
                    Send a query
                  </Link>
                  .
                </>
              }
              facts={[{ label: "Sheet", value: `${page} of ${pageCount}` }]}
            />
          }
        >
          <Container className="mt-12">
            <Feed
              threads={items}
              startNumber={total - (page - 1) * ASK_PAGE_SIZE}
            />
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </Container>
        </InnerSheet>
      </OwnerProvider>
    </Page>
  );
}
