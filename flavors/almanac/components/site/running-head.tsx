import { pageFor } from "@/flavors/almanac/content";
import { roman } from "@/flavors/almanac/lib/almanac";
import { epoch } from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * The almanac's running head, set at the top of each plate as a printed
 * page sets its folio: the plate number and what it is on the left, the
 * epoch on the right, over a hairline. Only the head: each page sets its
 * own title and layout below it.
 */
export function RunningHead({
  href,
  part,
  folio,
  className,
}: {
  /** The page, for its plate number and part. */
  href?: string;
  /** Overrides the part after the plate number. */
  part?: string;
  /** Overrides the right-hand print (the epoch by default). */
  folio?: string | undefined;
  className?: string;
}) {
  const page = href ? pageFor(href) : null;
  return (
    <p
      className={cn(
        "flex items-baseline justify-between gap-6 border-b border-line-strong pb-2 caps",
        className
      )}
    >
      <span>
        {page && page.plate > 0 ? (
          <>
            Plate {roman(page.plate)} <span aria-hidden>·</span>{" "}
          </>
        ) : null}
        {part ?? page?.part ?? ""}
      </span>
      <span className="figures">{folio ?? `Epoch ${epoch(new Date())}`}</span>
    </p>
  );
}
