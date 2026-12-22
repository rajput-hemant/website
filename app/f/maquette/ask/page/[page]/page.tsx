import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Feed } from "@/flavors/maquette/components/ask/feed";
import { Pagination } from "@/flavors/maquette/components/ask/pagination";
import { AskTable } from "@/flavors/maquette/components/ask/table";
import { Page } from "@/flavors/maquette/components/site/page";
import { TitleBlock } from "@/flavors/maquette/components/site/title-block";
import { Container } from "@/flavors/maquette/components/ui/container";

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
}: PageProps<"/f/maquette/ask/page/[page]">): Promise<Metadata> {
  return askListMetadata((await params).page);
}

export default async function AskListPage({
  params,
}: PageProps<"/f/maquette/ask/page/[page]">) {
  const resolved = await resolveAskPage((await params).page);
  if (!resolved) notFound();
  const { page, pageCount } = resolved;
  const { items, total } = await loadAskList(page);

  return (
    <Page>
      <OwnerProvider>
        <TitleBlock
          room="06 · Comment cards"
          sheet={`Board ${page} of ${pageCount}`}
          title="Earlier questions"
          lede={
            <>
              Older threads, latest activity first. Something to say?{" "}
              <Link
                href="/ask"
                className="underline decoration-cut underline-offset-[0.2em]"
              >
                Ask a question
              </Link>
              .
            </>
          }
          fields={[{ label: "Cards", value: `${items.length} on this board` }]}
        />
        <Container className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <AskTable
            threads={items}
            startNumber={total - (page - 1) * ASK_PAGE_SIZE}
            className="self-start lg:sticky lg:top-6 lg:order-last lg:col-span-5"
          />
          <div className="min-w-0 lg:col-span-7">
            <Feed
              threads={items}
              startNumber={total - (page - 1) * ASK_PAGE_SIZE}
            />
            <Pagination page={page} pageCount={pageCount} className="mt-10" />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
