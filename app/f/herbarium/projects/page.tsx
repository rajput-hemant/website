import type { Metadata } from "next";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Register } from "@/flavors/herbarium/components/specimen/register";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";
import { loadCollection } from "@/flavors/herbarium/lib/collection";
import {
  phenologiesIn,
  phenologyWords,
} from "@/flavors/herbarium/lib/herbarium";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The accessions register: every specimen in the order it was collected, one sheet open beside it. */
export default async function ProjectsPage() {
  const { entries, sheets, flora } = await loadCollection();
  const years = sheets.flatMap((s) => (s.year === null ? [] : [s.year]));
  const range =
    years.length > 0
      ? `${Math.min(...years)} to ${Math.max(...years)}`
      : "Undated";

  return (
    <Page>
      <PageHeader
        label="The collection"
        title={
          <>
            Accessions <em>register</em>
          </>
        }
        lede={page.description}
        meta={[
          { label: "Sheets", value: String(sheets.length) },
          { label: "Collected", value: range },
          {
            label: "Phenology",
            value: phenologiesIn(entries)
              .map(
                (p) =>
                  `${entries.filter((e) => e.params.phenology === p).length} ${phenologyWords[p].word.toLowerCase()}`
              )
              .join(", "),
          },
        ]}
      />
      <Container className="mt-section">
        <Register sheets={sheets} flora={flora} />
      </Container>
    </Page>
  );
}
