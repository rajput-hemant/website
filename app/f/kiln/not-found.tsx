import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { VesselPlate } from "@/flavors/kiln/components/vessel/vessel-plate";
import { pages } from "@/flavors/kiln/content";
import { pad2 } from "@/flavors/kiln/lib/catalogue";
import { readSource, vesselParams } from "@/flavors/kiln/lib/vessel/form";
import { drawPlate, type Plate } from "@/flavors/kiln/lib/vessel/plate";
import { generator } from "@/flavors/kiln/lib/vessel/random";

export const metadata: Metadata = {
  title: "A waster",
  robots: { index: false },
};

/** The line a pot cracked along in the kiln: everything below it survived. */
function fracture(plate: Plate): string {
  const random = generator(plate.params.seed);
  const r = plate.section.radius + 4;
  const crack = plate.top * 0.52;
  const points: string[] = [];
  for (let k = 0; k <= 12; k++) {
    const x = -r + (2 * r * k) / 12;
    const y = crack + (random() - 0.5) * 26 + (k % 2 ? 7 : -7);
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M ${-r} 40 L ${points.join(" L ")} L ${r} 40 Z`;
}

/**
 * A 404 as a waster: a pot that cracked in the firing, what is left of it
 * on the shelf, and every page of the catalogue.
 */
export default function NotFound() {
  const plate = drawPlate(
    vesselParams(
      readSource(
        {
          slug: "waster",
          year: 2024,
          stack: ["a", "b", "c", "d"],
          status: "archived",
        },
        2026
      )
    )
  );
  return (
    <Page>
      <Container className="grid gap-x-14 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="label">
            Kiln Book <span aria-hidden>·</span> 404, not in the catalogue
          </p>
          <h1 className="mt-5 text-display">
            This one cracked in the <em>kiln</em>
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            There is no page at this address. Potters call a piece lost in the
            firing a waster, and keep it as a reminder. Every page of the
            catalogue is below.
          </p>
          <nav aria-label="Pages" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry, i) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center gap-3 border-b border-line text-lead font-medium transition-colors duration-(--duration-ui) fine:hover:text-accent"
                  >
                    <span aria-hidden className="w-8 folio text-faint">
                      {pad2(i)}
                    </span>
                    {entry.label}
                    <span className="ml-auto text-sm font-normal text-soft">
                      {entry.room}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-5">
          <div className="stage mx-auto max-w-[26rem]">
            <VesselPlate
              plate={plate}
              id="waster"
              fracture={fracture(plate)}
              className="absolute inset-0 size-full"
            />
          </div>
        </div>
      </Container>
    </Page>
  );
}
