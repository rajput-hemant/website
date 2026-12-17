import type { Metadata } from "next";
import Link from "next/link";
import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import { Page } from "@/flavors/raking/components/site/page";
import { Container } from "@/flavors/raking/components/ui/container";
import { pages } from "@/flavors/raking/content";
import { drawGarden } from "@/flavors/raking/lib/garden/drawing";
import { gardenModel } from "@/flavors/raking/lib/garden/model";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/** One stone that is no longer there: its rings are raked round nothing. */
const missing = gardenModel(
  [
    {
      slug: "not-found",
      name: "",
      status: "maintained",
      year: null,
      stack: 7,
      featured: true,
    },
  ],
  "wide"
);
const drawing = { ...drawGarden(missing), stones: [] };

/**
 * A 404 as a garden with a stone lifted out: the rake still rings the
 * place where it lay. Static, so it needs no scene and prints.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">
          Only the rings are left here
        </h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          Whatever stood at this address has been lifted out of the garden,
          though the rake still goes round where it lay. Every page that remains
          is below.
        </p>
      </Container>
      <div className="rl-plate relative mx-auto mt-12 aspect-[2/1] w-full max-w-[110rem]">
        <div className="rl-plate-layer absolute inset-0">
          <PlateDrawing drawing={drawing} id="missing" />
        </div>
        <div aria-hidden className="rl-veranda absolute inset-x-0 bottom-0" />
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
