import type { SpectrumLine } from "@/flavors/lens/lib/spectrum";
import { cssVars } from "@/flavors/lens/lib/utils";

/** The graticule's rows; its columns follow the glass's stretch. */
const ROWS = 32;

/** `#rrggbb` at `alpha`, as `#rrggbbaa`. */
const withAlpha = (color: string, alpha: number) =>
  `${color}${Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0")}`;

/**
 * What the glass has to bend besides the title: a stage graticule (a fine
 * engraved grid in an oval field, the kind a microscope slide carries), a
 * crosshair, and, on a project's plate, its spectrum: one coloured line per
 * tool in its stack (`spectrumLines`). Through the glass the grid swells
 * evenly across the face and bows and parts into colour at the rim, which
 * is what makes the glass read as glass. In the dark field a faint light
 * table glows under it.
 *
 * Above and below the title it engraves where the work lives, its site
 * and its source, as the project gives them: the plate's only words that
 * are the work's own, set small for the glass to bring up.
 *
 * `photographed` marks the pieces the scene draws into its picture of the
 * plate (`plate-texture.ts`); the poster's loupe sets the same matter
 * unmarked. The field is sized to the glass (`stretch` wide), so it sits
 * under it on every bench.
 */
export function PlateMatter({
  lines = [],
  addresses = [],
  stretch = 1,
  photographed = false,
}: {
  lines?: readonly SpectrumLine[] | undefined;
  addresses?: readonly string[] | undefined;
  stretch?: number;
  photographed?: boolean;
}) {
  const cols = Math.max(8, Math.round((ROWS * stretch) / 8) * 8);
  const mark = (name: string) => (photographed ? { [name]: "" } : {});
  return (
    <span
      aria-hidden
      className="plate-matter"
      style={cssVars({ "--stretch": String(stretch) })}
    >
      <span className="plate-glow" {...mark("data-plate-glow")} />
      <span
        className="plate-graticule"
        style={cssVars({ "--cols": String(cols), "--rows": String(ROWS) })}
        data-cols={cols}
        data-rows={ROWS}
        {...mark("data-plate-grid")}
      />
      <span className="plate-ring" {...mark("data-plate-ring")} />
      <span className="plate-cross" {...mark("data-plate-rule")} />
      {lines.map((line) => {
        // Each line runs the height of the oval field where it crosses it.
        const x = line.at * 2 - 1;
        const chord = Math.sqrt(Math.max(0, 1 - x * x)) * 0.92;
        return (
          <span
            key={line.name}
            className="plate-emission"
            data-line={line.name}
            style={{
              left: `${(line.at * 100).toFixed(2)}%`,
              top: `${((1 - chord) * 50).toFixed(2)}%`,
              height: `${(chord * 100).toFixed(2)}%`,
              width: line.weight > 0.7 ? 2 : 1,
              background: withAlpha(line.color, 0.3 + line.weight * 0.35),
            }}
            {...mark("data-plate-rule")}
          />
        );
      })}
      {addresses.slice(0, 2).map((address, i) => (
        <span
          key={address}
          className="plate-address"
          data-at={i === 0 ? "top" : "bottom"}
          {...mark("data-plate-text")}
        >
          {address}
        </span>
      ))}
    </span>
  );
}
