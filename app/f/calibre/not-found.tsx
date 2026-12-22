import type { Metadata } from "next";
import Link from "next/link";
import { EmptyRegister } from "@/flavors/calibre/components/register/empty-register";
import { Page } from "@/flavors/calibre/components/site/page";
import { SceneSlot } from "@/flavors/calibre/components/site/scene-slot";
import { Container } from "@/flavors/calibre/components/ui/container";
import { pages } from "@/flavors/calibre/content";
import { roman } from "@/flavors/calibre/lib/movement";
import { encodeBoard } from "@/flavors/calibre/lib/scene/poses";

import { getProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Stopped",
  robots: { index: false },
};

/**
 * A 404 as the register's empty state: every jewel in its setting and, at
 * XII under the index, a setting with no stone. The movement in the window
 * is stopped. Every page of the movement is listed beside it.
 */
export default async function NotFound() {
  const projects = await getProjects();
  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="spec">Stopped · 404</p>
          <h1 className="mt-5 font-display text-[clamp(2.75rem,1.8rem+4.4vw,6rem)] leading-[0.95]">
            The movement <em>stopped</em> here
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            No jewel is set at this address: the setting under the index is
            empty and the balance is at rest. Every page of the movement is
            listed here.
          </p>
          <nav aria-label="Pages" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center gap-3 border-b border-line text-lead font-medium transition-[color,background-color,border-color,text-decoration-color] duration-(--duration-ui) fine:hover:text-steel"
                  >
                    <span aria-hidden className="w-10 numeral-italic text-soft">
                      {entry.hour !== null ? roman(entry.hour) : "·"}
                    </span>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-5">
          <EmptyRegister
            count={projects.length}
            caption="XII · an empty setting · 404"
          >
            <SceneSlot
              route="notfound"
              board={encodeBoard({ jewels: projects.length, lit: 0 })}
            />
          </EmptyRegister>
        </div>
      </Container>
    </Page>
  );
}
