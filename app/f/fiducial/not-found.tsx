import type { Metadata } from "next";
import Link from "next/link";
import { PlateDrawing } from "@/flavors/fiducial/components/chamber/plate-drawing";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { pages } from "@/flavors/fiducial/content";
import { drawChamber } from "@/flavors/fiducial/lib/chamber/drawing";
import type { Shape } from "@/flavors/fiducial/lib/chamber/frame";
import { chamberModel } from "@/flavors/fiducial/lib/chamber/model";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A blank frame: the chamber pulsed, the beams crossed, and nothing
 * happened. Only the passing beams, their delta rays and the fiducials.
 */
function blankFrame(shape: Shape) {
  return drawChamber(chamberModel([], shape));
}

const wide = blankFrame("wide");
const tall = blankFrame("tall");

/**
 * A 404 as the frame a scanner marks blank: the beams went straight
 * through and no event was found. Static, so it needs no scene and prints.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">No event on this frame</h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          The beam went straight through and nothing happened at this address.
          The scanner has marked it blank. Every page that remains is below.
        </p>
      </Container>
      <div className="fd-figure mt-12">
        <div className="fd-plate relative aspect-[4/5] w-full overflow-hidden md:aspect-[2/1]">
          <div aria-hidden className="absolute inset-0">
            <PlateDrawing
              drawing={wide}
              id="blank-wide"
              className="max-md:hidden"
            />
            <PlateDrawing
              drawing={tall}
              id="blank-tall"
              className="md:hidden"
            />
          </div>
          <p aria-hidden className="fd-blank">
            <span>Blank</span>
            <span>404</span>
          </p>
        </div>
      </div>
      <Container>
        <nav aria-label="Pages" className="mt-14">
          <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-4">
            {pages.map((entry) => (
              <li key={entry.href}>
                <Link
                  href={entry.href}
                  className="flex min-h-14 items-center justify-between gap-3 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
                >
                  {entry.label}
                  <span aria-hidden className="label">
                    {entry.part}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </Page>
  );
}
