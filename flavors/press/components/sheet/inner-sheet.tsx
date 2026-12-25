import * as React from "react";
import { LazySceneLoader } from "@/flavors/press/components/scene/lazy-scene-loader";
import type { SceneRoute } from "@/flavors/press/lib/scene/poses";
import { cn } from "@/flavors/press/lib/utils";

import { SheetFolio } from "./sheet-folio";
import { SheetStepper } from "./sheet-stepper";

/**
 * Every inner sheet's furniture: the gripper rail on the left and the sheet
 * to its right. The press itself stays on the title sheet; here each page's
 * own object leads, and the rail carries where this sheet falls in the set
 * (its folio, and the eight sheets imposed with this one solid) and steps
 * to the neighbouring sheets. Below lg the rail follows the sheet as the
 * stepper alone.
 *
 * The head hosts the session canvas without drawing the press (a bare host,
 * no pointer), so the page's own views go live from the first screen.
 */
export function InnerSheet({
  route,
  sheet,
  head,
  children,
  className,
}: {
  route: SceneRoute;
  sheet: number | null;
  head: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto grid w-full max-w-[96rem] gap-x-[clamp(2rem,1rem+2vw,3.5rem)] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)] lg:grid-cols-[14.5rem_minmax(0,1fr)] print:block print:max-w-none print:p-0",
        className
      )}
    >
      <div className="relative min-w-0 lg:col-start-2 lg:row-start-1">
        <div
          aria-hidden
          data-scene-slot
          data-scene-route={route}
          data-print="hide"
          className="pointer-events-none absolute inset-0 select-none"
        >
          <LazySceneLoader route={route} bare />
        </div>
        {head}
      </div>
      <div className="min-w-0 lg:col-start-2">{children}</div>
      <aside
        aria-label="Where this sheet falls"
        data-print="hide"
        className="max-lg:mt-12 max-lg:border-t max-lg:border-ink max-lg:pt-6 lg:col-start-1 lg:row-span-2 lg:row-start-1"
      >
        <div className="grid gap-6 lg:sticky lg:top-6">
          <SheetFolio sheet={sheet} className="max-lg:hidden" />
          <SheetStepper sheet={sheet} />
        </div>
      </aside>
    </div>
  );
}
