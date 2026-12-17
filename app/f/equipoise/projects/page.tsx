import type { Metadata } from "next";
import { ElementKey } from "@/flavors/equipoise/components/mobile/element-key";
import { MobileFrame } from "@/flavors/equipoise/components/mobile/mobile-frame";
import { PaintLegend } from "@/flavors/equipoise/components/mobile/paint-legend";
import { Page } from "@/flavors/equipoise/components/site/page";
import { Container } from "@/flavors/equipoise/components/ui/container";
import { PageHeader } from "@/flavors/equipoise/components/ui/page-header";
import { SectionHead } from "@/flavors/equipoise/components/ui/section-head";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/equipoise/lib/collection";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Every element of the mobile, with the key that names it. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.elements.length;
  const live = c.elements.filter(
    (el) => el.status === "active" || el.status === "maintained"
  ).length;
  return (
    <Page>
      <PageHeader
        part="Elements"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Elements", value: count },
          { label: "Still moving", value: live },
          { label: "Made", value: yearSpan(c) },
        ]}
        aside={<MobileFrame sources={c.sources} route="projects" />}
      >
        <p className="mt-10 max-w-[44ch] caption text-soft">
          {capital(plural(count, "sheet"))}, one per project. The colour is its
          status, the area grows with every year since it was made, and the
          silhouette is cut from its name, so it always hangs the same.
        </p>
      </PageHeader>

      <Container
        as="section"
        aria-labelledby="register-heading"
        className="mt-section"
      >
        <SectionHead
          id="register-heading"
          kicker="Key"
          title="Every element, as it hangs"
          aside={<PaintLegend elements={c.elements} className="normal-case" />}
          className="border-b-0"
        />
        <ElementKey entries={c.entries} />
      </Container>
    </Page>
  );
}
