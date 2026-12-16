import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { Container } from "@/flavors/broadside/components/ui/container";
import { pages } from "@/flavors/broadside/content";
import { COVER, coverPlate, platesOf } from "@/flavors/broadside/lib/plates";

import { getProfile, getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

export const metadata: Metadata = {
  title: "Misprint",
  robots: { index: false },
};

/** A 404 as a misprint: the sheet is blank at this address, every real one is listed. */
export default async function NotFound() {
  const [profile, projects] = await Promise.all([getProfile(), getProjects()]);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    orderProjectsForCatalog(projects)
  );
  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="meta">Misprint · 404</p>
          <h1 className="misregister mt-5 font-display text-display font-extrabold">
            Nothing is printed <span className="serif">here</span>
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            There is no sheet at this address. Every sheet that exists is below.
          </p>
          <nav aria-label="Pages" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center gap-3 border-b border-line text-lead font-medium transition-colors duration-(--duration-ui) fine:hover:text-signal-ink"
                  >
                    <span aria-hidden className="w-10 meta">
                      {entry.n}
                    </span>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-5">
          <SceneSlot
            route="notfound"
            lit={COVER}
            plates={plates}
            className="mx-auto aspect-[4/5] w-full max-w-[28rem]"
          />
        </div>
      </Container>
    </Page>
  );
}
