import Link from "next/link";
import { actionLinkClass } from "@/flavors/broadside/components/ui/link-class";

/**
 * A section of the cover under a double rule: the sheet it comes from in
 * small print, the title, a count, and the way through to the full sheet.
 */
export function RuleHead({
  id,
  folio,
  title,
  aside,
  href,
  action,
}: {
  id: string;
  folio: string;
  title: string;
  aside?: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b-[6px] border-double border-ink pb-3">
      <div>
        <p className="meta text-ink">
          {folio}
          {aside ? <span className="text-faint"> · {aside}</span> : null}
        </p>
        <h2 id={id} className="mt-1 text-h2">
          {title}
        </h2>
      </div>
      <Link href={href} className={actionLinkClass}>
        {action}
      </Link>
    </div>
  );
}
