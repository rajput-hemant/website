import * as React from "react";
import {
  SceneSlot,
  type SceneRoute,
} from "@/flavors/press/components/site/scene-slot";
import { cn } from "@/flavors/press/lib/utils";

import { SheetStepper } from "./sheet-stepper";

/**
 * Every inner sheet's furniture: the press in the gripper rail on the left,
 * where the sheet comes off it, and the sheet itself to its right. The rail
 * stays put across pages (the press keeps its view-transition name), prints
 * whatever you point at on the sheet, and steps to the neighbouring sheets.
 * Below lg the rail follows the sheet, so the page's own work comes first.
 */
export function InnerSheet({
  route,
  sheet,
  caption,
  head,
  children,
  className,
}: {
  route: SceneRoute;
  sheet: number | null;
  /** What the press does on this sheet, under it. */
  caption: string;
  head: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto grid w-full max-w-[96rem] gap-x-[clamp(2rem,1rem+2vw,3.5rem)] gap-y-12 px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)] lg:grid-cols-[14.5rem_minmax(0,1fr)] print:block print:max-w-none print:p-0",
        className
      )}
    >
      <div className="min-w-0 lg:col-start-2 lg:row-start-1">{head}</div>
      <div className="min-w-0 lg:col-start-2">{children}</div>
      <aside
        aria-label="The press"
        data-print="hide"
        className="max-lg:mt-8 max-lg:border-t max-lg:border-ink max-lg:pt-6 lg:col-start-1 lg:row-span-2 lg:row-start-1"
      >
        <div className="grid gap-4 max-lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] max-lg:items-end lg:sticky lg:top-6">
          <SceneSlot
            route={route}
            caption={caption}
            className="w-full"
            compact
          />
          <SheetStepper sheet={sheet} />
        </div>
      </aside>
    </div>
  );
}
