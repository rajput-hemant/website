import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/runout/components/ask/feed";
import { Pagination } from "@/flavors/runout/components/ask/pagination";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";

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

export default async function AskListPage({
  params,
}: PageProps<"/f/runout/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <PageHeader
          number={6}
          kicker="Correspondence"
          title="Earlier letters"
          lede={
            <>
              Older threads, latest activity first. Something to say?{" "}
              <Link
                href="/ask"
                className="underline decoration-accent underline-offset-[0.24em]"
              >
                Write a letter
              </Link>
              .
            </>
          }
          meta={[{ label: "Page", value: `${page} of ${pageCount}` }]}
        />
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
