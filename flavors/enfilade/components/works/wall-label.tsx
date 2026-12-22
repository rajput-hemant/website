import { collections, type Exhibit } from "@/flavors/enfilade/lib/gallery";
import { cn } from "@/flavors/enfilade/lib/utils";

/** The collection word, with its plain meaning a hover or a screen reader away. */
export function Collection({
  status,
  className,
}: {
  status: Exhibit["project"]["status"];
  className?: string;
}) {
  const collection = collections[status];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden
        data-material={collection.material}
        className="size-2 shrink-0 rounded-full bg-current data-[material=basalt]:bg-transparent data-[material=basalt]:ring-1 data-[material=basalt]:ring-current data-[material=frame]:bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] data-[material=frame]:ring-1 data-[material=frame]:ring-current data-[material=plaster]:opacity-60"
      />
      <abbr title={collection.meaning} className="no-underline">
        {collection.word}
      </abbr>
      <span className="sr-only"> ({collection.meaning})</span>
    </span>
  );
}
