import { cornerTexts } from "@/flavors/almanac/lib/plate";
import { cn } from "@/flavors/almanac/lib/utils";

/** The plate's corner prints: its number, the epoch, the projection and the field. */
export function PlateCorners({
  plate,
  epoch,
  fov,
}: {
  plate: string;
  epoch: string;
  fov: number;
}) {
  const text = cornerTexts(plate, epoch, fov);
  const corner =
    "pointer-events-none absolute z-[12] mono bg-sky-ground px-1 text-[0.6875rem] text-sky-ink/70";
  return (
    <div aria-hidden className="contents">
      <span data-plate-corner className={cn(corner, "top-2.5 left-3")}>
        {text.tl}
      </span>
      <span data-plate-corner className={cn(corner, "top-2.5 right-3")}>
        {text.tr}
      </span>
      <span
        data-plate-corner="foot"
        className={cn(corner, "bottom-2.5 left-3 max-sm:hidden")}
      >
        {text.bl}
      </span>
      <span
        data-plate-corner="foot"
        className={cn(corner, "right-3 bottom-2.5")}
      >
        {text.br}
      </span>
    </div>
  );
}
