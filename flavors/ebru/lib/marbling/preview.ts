import { encodePng } from "./png";
import { pull, type Crop } from "./raster";
import type { Sheet } from "./sheet";

/**
 * A sheet pulled small on the server, as a data URL: the plate's ground
 * until the painter draws it sharp in the browser (and what shows with no
 * script at all). A few hundred bytes to a couple of kilobytes.
 */
export function previewOf(
  sheet: Pick<Sheet, "ops" | "inks" | "paper">,
  crop: Crop,
  width: number,
  height: number
): string {
  const rgb = pull(sheet.ops, sheet.inks, sheet.paper, width, height, crop);
  const png = encodePng(rgb, width, height);
  return `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
}
