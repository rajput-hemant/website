import { barcode } from "@/flavors/herbarium/lib/herbarium";
import { cn } from "@/flavors/herbarium/lib/utils";

/** The accession's barcode, decorative: the number is printed as text beside it. */
export function Barcode({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  const widths = barcode(code);
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push({ x, w });
    x += w;
  });
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${x} 20`}
      preserveAspectRatio="none"
      className={cn("block h-6 w-28 text-ink", className)}
    >
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={0}
          width={bar.w}
          height={20}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
