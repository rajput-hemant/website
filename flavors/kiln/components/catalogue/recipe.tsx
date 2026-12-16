import type { RecipeLine } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";

/**
 * The stack written as a glaze recipe: each material in parts per hundred,
 * with a bar for its share and the total. An empty stack says so.
 */
export function Recipe({
  lines,
  id,
  className,
}: {
  lines: readonly RecipeLine[];
  id: string;
  className?: string;
}) {
  if (lines.length === 0) {
    return (
      <p className={cn("text-soft", className)}>
        No recipe was written down for this glaze.
      </p>
    );
  }
  return (
    <table
      aria-labelledby={id}
      className={cn("w-full border-collapse", className)}
    >
      <thead>
        <tr className="border-b border-line-strong">
          <th scope="col" className="pb-2 text-left label">
            Material
          </th>
          <th scope="col" className="pb-2 text-right label">
            Parts
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.material} className="border-b border-line">
            <th scope="row" className="py-2.5 pr-4 text-left font-medium">
              <span className="block [overflow-wrap:anywhere]">
                {line.material}
              </span>
              <span aria-hidden className="mt-1.5 block h-[3px] bg-line">
                <span
                  className="block h-full bg-accent/70"
                  style={{ width: `${line.parts}%` }}
                />
              </span>
            </th>
            <td className="py-2.5 text-right align-top figures">
              {line.parts}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" className="pt-2.5 text-left label">
            Total
          </th>
          <td className="pt-2.5 text-right font-medium figures">100</td>
        </tr>
      </tfoot>
    </table>
  );
}
