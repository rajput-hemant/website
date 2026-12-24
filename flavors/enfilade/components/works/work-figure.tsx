import type { Form, Material } from "@/flavors/enfilade/lib/gallery";
import { silhouette, workHeight } from "@/flavors/enfilade/lib/scene/forms";
import { cn } from "@/flavors/enfilade/lib/utils";

const strokes: Record<Material, string> = {
  bronze: "stroke-scene-bronze",
  plaster: "stroke-scene-plaster",
  basalt: "stroke-scene-basalt",
  frame: "stroke-scene-frame",
};

const fills: Record<Material, string> = {
  bronze: "fill-scene-bronze",
  plaster: "fill-scene-plaster stroke-line-strong",
  basalt: "fill-scene-basalt",
  frame: "fill-none stroke-scene-frame",
};

/**
 * A work standing on its plinth under its beam, drawn flat from its own
 * silhouette (the shape the 3D room extrudes), at the same scale for every
 * work, so a row of them reads as the hang does: tall works stand tall.
 */
export function WorkFigure({
  form,
  material,
  height,
  tools = 0,
  patina = 0,
  className,
}: {
  form: Form;
  material: Material;
  height: number;
  /** Notches on the plinth, one per tool. */
  tools?: number;
  /** 0 (newest) to 9 (oldest): how far the cast has weathered. */
  patina?: number;
  className?: string;
}) {
  const h = workHeight(height);
  // Metres to plan units: the plinth is 0.72 m wide and 1 m tall.
  const s = 100;
  const ground = 300;
  const top = ground - 100;
  const pieces = silhouette(form, h, tools);
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 300"
      className={cn("overflow-visible", className)}
    >
      <polygon
        points={`88,0 112,0 176,${ground} 24,${ground}`}
        className="work-beam fill-scene-spot"
      />
      <ellipse
        cx="100"
        cy={ground}
        rx="80"
        ry="9"
        className="fill-scene-spot opacity-50"
      />
      <rect
        x={100 - 36}
        y={top}
        width="72"
        height="100"
        className="fill-scene-plinth stroke-line"
      />
      {/* A notch per tool, under the plinth's top, as the rooms cut them. */}
      {Array.from({ length: tools }, (_, k) => (
        <rect
          key={k}
          x={100 + (k - (tools - 1) / 2) * 6.4 - 1.2}
          y={top + 4.5}
          width="2.4"
          height="11"
          className="fill-scene-notch"
        />
      ))}
      {/* The work's shadow thrown on the wall behind it, so by day a white
          work reads against it, not against the page's cream. */}
      {material === "frame" ? null : (
        <g className="work-cast" transform="translate(9 5)">
          <Pieces pieces={pieces} top={top} s={s} cast />
        </g>
      )}
      <ellipse
        cx="100"
        cy={ground - 1}
        rx="44"
        ry="4"
        className="work-contact"
      />
      <g
        className={cn(fills[material], "work-form")}
        strokeWidth={material === "frame" ? 2 : 1}
      >
        <Pieces pieces={pieces} top={top} s={s} ringClass={strokes[material]} />
      </g>
      {/* Age: the same verdigris the rooms lay on an old cast. */}
      {patina > 0 && material !== "frame" ? (
        <g
          className="fill-scene-verdigris stroke-scene-verdigris"
          style={{ opacity: (patina / 9) * 0.4 }}
        >
          <Pieces pieces={pieces} top={top} s={s} />
        </g>
      ) : null}
    </svg>
  );
}

/** The work's pieces in plan units; `cast` draws them as a flat shadow. */
function Pieces({
  pieces,
  top,
  s,
  ringClass,
  cast = false,
}: {
  pieces: ReturnType<typeof silhouette>;
  top: number;
  s: number;
  ringClass?: string;
  cast?: boolean;
}) {
  return pieces.map((piece, i) =>
    piece.kind === "disc" ? (
      piece.hole !== undefined ? (
        <circle
          key={i}
          cx={100 + piece.cx * s}
          cy={top - piece.cy * s}
          r={((piece.r + piece.hole) / 2) * s}
          className={cn("fill-none", cast ? "work-cast-ring" : ringClass)}
          strokeWidth={(piece.r - piece.hole) * s}
        />
      ) : (
        <circle
          key={i}
          cx={100 + piece.cx * s}
          cy={top - piece.cy * s}
          r={piece.r * s}
        />
      )
    ) : (
      <polygon
        key={i}
        points={piece.points
          .map(
            ([x, y]) =>
              `${(100 + x * s).toFixed(1)},${(top - y * s).toFixed(1)}`
          )
          .join(" ")}
      />
    )
  );
}
