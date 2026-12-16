import * as React from "react";
import { cn } from "@/flavors/device/lib/utils";

export type SpecRow = { label: string; value: React.ReactNode };

/** A datasheet table: legends in mono on the left, values on the right, hairlines between. */
export function SpecTable({
  rows,
  caption,
  className,
}: {
  rows: readonly SpecRow[];
  caption?: string;
  className?: string;
}) {
  return (
    <table className={cn("spec-table", className)}>
      {caption ? (
        <caption className="pb-3 text-left label">{caption}</caption>
      ) : null}
      <tbody className="border-t border-line-strong">
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row" className="w-[42%] pr-4 align-baseline label">
              {row.label}
            </th>
            <td className="figure text-[0.9375rem]">{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
