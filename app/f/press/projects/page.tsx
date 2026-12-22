import type { Metadata } from "next";
import { PlateFig } from "@/flavors/press/components/print/plate-fig";
import { ImposedSheet } from "@/flavors/press/components/projects/imposed-sheet";
import { SignaturesPoster } from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { pageCount } from "@/flavors/press/lib/imposition";
import { VIEW, viewData } from "@/flavors/press/lib/scene/views";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Sheet 2: every signature imposed on one press sheet, in the owner's
 * order (the signature numbers every page uses), ready to fold.
 */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const featured = projects.filter((p) => p.featured).length;
  const sigs = projects.map((p) => ({
    id: p.slug,
    solid: p.featured === true,
  }));

  return (
    <Page>
      <InnerSheet
        route="projects"
        sheet={2}
        caption="Fig. 2  The press prints the signature you point at."
        head={
          <SheetHead
            sheet={2}
            job="Imposition"
            title={page.title}
            facts={[
              { label: "Signatures", value: projects.length },
              { label: "Pages", value: pageCount(projects.length) },
              { label: "Solid on the strip", value: `${featured} featured` },
            ]}
          >
            {/* Lede and Fig. 1 share a row, so the sheet itself starts on the first screen. */}
            <div className="mt-6 grid items-end gap-6 lg:ml-[33%] lg:grid-cols-[minmax(0,34ch)_minmax(0,1fr)] lg:gap-10">
              <p className="text-[clamp(1.1875rem,1rem+0.7vw,1.5rem)] leading-[1.22] font-medium tracking-[-0.012em]">
                {page.description}
              </p>
              {/* The signatures: spread while the sheet lies imposed, gathered once it is folded. */}
              <PlateFig
                stacked
                caption={
                  <>
                    Fig. 1 &nbsp;The signatures: spread on the sheet, gathered
                    when it folds
                  </>
                }
              >
                <ViewSlot
                  id={VIEW.signatures}
                  data={viewData<typeof VIEW.signatures>({ sigs })}
                  className="h-16 w-full"
                  poster={<SignaturesPoster solid={sigs.map((s) => s.solid)} />}
                />
              </PlateFig>
            </div>
          </SheetHead>
        }
      >
        <ImposedSheet projects={projects} />
      </InnerSheet>
    </Page>
  );
}
