import Link from "next/link";
import { sheets } from "@/flavors/press/content";
import { cn } from "@/flavors/press/lib/utils";

import { pad2 } from "@/lib/pad2";

/**
 * Leafing through the set: the sheet before and after this one. A sheet
 * outside the set (the owner page, a 404) steps back to the title sheet.
 */
export function SheetStepper({
  sheet,
  className,
}: {
  sheet: number | null;
  className?: string;
}) {
  const at = sheet ? sheets.findIndex((s) => s.n === sheet) : -1;
  const prev = at > 0 ? sheets[at - 1] : undefined;
  const next = at >= 0 ? sheets[at + 1] : sheets[0];
  return (
    <nav
      aria-label="Previous and next sheet"
      className={cn("grid grid-cols-2 gap-px bg-rule", className)}
    >
      {prev ? (
        <Link
          href={prev.href}
          data-cursor={`Sheet ${prev.n}`}
          className="group grid min-h-14 content-center gap-0.5 bg-paper px-2 py-2"
        >
          <span className="slug">← Sheet {pad2(prev.n)}</span>
          <span className="text-sm font-bold underline decoration-transparent decoration-2 underline-offset-[0.25em] fine:group-hover:decoration-pink">
            {prev.label}
          </span>
        </Link>
      ) : (
        <span className="bg-paper" />
      )}
      {next ? (
        <Link
          href={next.href}
          data-cursor={`Sheet ${next.n}`}
          className="group grid min-h-14 content-center justify-items-end gap-0.5 bg-paper px-2 py-2 text-right"
        >
          <span className="slug">Sheet {pad2(next.n)} →</span>
          <span className="text-sm font-bold underline decoration-transparent decoration-2 underline-offset-[0.25em] fine:group-hover:decoration-pink">
            {next.label}
          </span>
        </Link>
      ) : (
        <span className="bg-paper" />
      )}
    </nav>
  );
}
