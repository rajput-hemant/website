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
  const corner =
    "pointer-events-none absolute z-[12] mono bg-sky-ground/85 px-1 text-[0.6875rem] text-sky-ink/70";
  return (
    <div aria-hidden className="contents">
      <span className={cn(corner, "top-2.5 left-3")}>Plate {plate}</span>
      <span className={cn(corner, "top-2.5 right-3")}>Epoch {epoch}</span>
      <span className={cn(corner, "bottom-2.5 left-3 max-sm:hidden")}>
        Gnomonic, field {Math.round(fov)}°
      </span>
      <span className={cn(corner, "right-3 bottom-2.5")}>Lim. mag. 6.5</span>
    </div>
  );
}
