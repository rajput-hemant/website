"use client";

import * as React from "react";
import Link from "next/link";
import {
  phenologyWords,
  roman,
  type SheetData,
} from "@/flavors/herbarium/lib/herbarium";

import { SpecimenSheet } from "./specimen-sheet";
import { useDwell } from "./use-dwell";

/**
 * The accessions register beside one sheet. Resting the pointer on a row,
 * or tabbing to it, lays that specimen's sheet on the bench and grows it;
 * the row itself links to the full sheet. On a phone the sheet sits above
 * the register and a tap simply opens the sheet.
 */
export function Register({
  sheets,
  flora,
}: {
  sheets: readonly SheetData[];
  flora: string;
}) {
  const [shown, setShown] = React.useState(0);
  const dwell = useDwell(setShown);
  const sheet = sheets[shown] ?? sheets[0];
  if (!sheet) return null;
  return (
    <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-6">
          <SpecimenSheet sheet={sheet} flora={flora} route="projects" compact />
        </div>
      </div>
      <div className="lg:col-span-7">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            The accessions register: every project as a specimen, in the order
            it was collected.
          </caption>
          <thead>
            <tr className="border-b border-line-strong">
              <th scope="col" className="pb-3 label font-normal">
                Tab.
              </th>
              <th scope="col" className="pb-3 label font-normal">
                Specimen
              </th>
              <th
                scope="col"
                className="pr-3 pb-3 label font-normal max-sm:hidden"
              >
                Collected
              </th>
              <th scope="col" className="pb-3 text-right label font-normal">
                Phenology
              </th>
            </tr>
          </thead>
          <tbody>
            {sheets.map((s, i) => (
              <tr
                key={s.slug}
                data-shown={i === shown ? "" : undefined}
                onPointerEnter={() => dwell.enter(i)}
                onPointerLeave={dwell.leave}
                onFocus={() => dwell.enter(i)}
                className="group border-b border-line align-baseline transition-colors duration-(--duration-ui) data-shown:bg-raise"
              >
                <td className="py-4 pr-3 pl-2 label figures group-data-shown:text-accent">
                  {roman(s.n)}
                </td>
                <td className="py-4 pr-3">
                  <Link
                    href={`/projects/${s.slug}`}
                    className="block min-h-11 outline-offset-4"
                  >
                    <span className="block text-lead leading-tight fine:group-hover:text-accent">
                      {s.name}
                    </span>
                    <span className="block text-sm text-soft">
                      <span className="binomial">
                        {s.genus} {s.epithet}
                      </span>
                      <span className="max-sm:hidden">
                        {" "}
                        &middot; {s.tagline}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="py-4 pr-3 text-soft figures max-sm:hidden">
                  {s.year ?? "Undated"}
                </td>
                <td className="py-4 pr-2 text-right label whitespace-nowrap">
                  {phenologyWords[s.phenology].word}
                  <span className="sr-only">
                    {" "}
                    ({phenologyWords[s.phenology].meaning.toLowerCase()})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
