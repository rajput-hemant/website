import { poses, type SceneRoute } from "@/flavors/darkroom/lib/scene/poses";
import {
  composePrint,
  parseBoard,
  PRINT_H,
  PRINT_W,
} from "@/flavors/darkroom/lib/scene/prints";
import { trayDrawing, VIEW_H, VIEW_W } from "@/flavors/darkroom/lib/scene/tray";

import { PrintSvg } from "./print-svg";

/**
 * The developer tray as the scene draws it at rest: the same tray through
 * the same camera, turned by this page's yaw (`lib/scene/tray.ts`), with
 * the print that lies in it for this page laid on its floor. It is the
 * poster until the canvas is ready, and the whole scene without WebGL,
 * with the scene off, or on low power, so the swap is a change of light,
 * not of picture.
 */
export function ScenePoster({
  route,
  board,
}: {
  route: SceneRoute;
  board: string | null;
}) {
  const pose = poses[route];
  const shapes = composePrint(pose.print, parseBoard(board));
  const tray = trayDrawing(pose.yaw);
  const id = `poster-${route}`;
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      aria-hidden
      focusable="false"
      className="block h-full w-full"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect width={PRINT_W} height={PRINT_H} />
        </clipPath>
        {/* The lamp stands over the tray's far left corner. */}
        <radialGradient id={`${id}-lamp`} cx="0.3" cy="0.22" r="0.75">
          <stop
            offset="0"
            className="[stop-color:var(--color-scene-light)]"
            stopOpacity="0.5"
          />
          <stop
            offset="1"
            className="[stop-color:var(--color-scene-light)]"
            stopOpacity="0"
          />
        </radialGradient>
        {/* By safelight the lamp floods the tray's far left wall and floor
            and leaves a hot spot on the print, as the live scene lights it. */}
        <radialGradient id={`${id}-safe`} cx="0.16" cy="0.3" r="0.9">
          <stop offset="0" stopColor="rgb(255 130 70)" />
          <stop offset="0.45" stopColor="rgb(235 60 28)" stopOpacity="0.85" />
          <stop offset="1" stopColor="rgb(60 15 8)" stopOpacity="0.3" />
        </radialGradient>
        <radialGradient id={`${id}-hot`} cx="0.16" cy="0.18" r="0.55">
          <stop offset="0" stopColor="rgb(255 236 205)" stopOpacity="0.8" />
          <stop offset="1" stopColor="rgb(255 236 205)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-fall`} cx="0.18" cy="0.18" r="1">
          <stop offset="0.45" stopColor="white" />
          <stop offset="1" stopColor="rgb(215 210 220)" />
        </radialGradient>
      </defs>
      <path className="poster-tray" d={tray.outline} />
      <path className="fill-scene-light opacity-35" d={tray.opening} />
      <path className="poster-tray" d={tray.floor} />
      {tray.ribs.map((d, i) => (
        <path key={i} className="poster-tray opacity-70" d={d} />
      ))}
      {/* The tray's own glow (the scene's emissive), screened over it. */}
      <path className="poster-glow" d={tray.outline} />
      <path fill={`url(#${id}-lamp)`} d={tray.floor} />
      <path
        className="poster-safelight mix-blend-screen"
        fill={`url(#${id}-safe)`}
        d={tray.opening}
      />
      <g transform={tray.printMatrix}>
        <rect className="fill-scene-paper" width={PRINT_W} height={PRINT_H} />
        <g clipPath={`url(#${id}-clip)`}>
          {/* Raising the enlarger (`--enlarge`, project pages) crops into the frame. */}
          <g className="poster-print">
            <rect width={PRINT_W} height={PRINT_H} fill="none" />
            <PrintSvg shapes={shapes} />
          </g>
          {/* The lamp grades the print toward its own colour, as the shader does. */}
          <rect className="poster-grade" width={PRINT_W} height={PRINT_H} />
          <rect
            className="poster-safelight mix-blend-screen"
            fill={`url(#${id}-hot)`}
            width={PRINT_W}
            height={PRINT_H}
          />
          <rect
            className="poster-safelight mix-blend-multiply"
            fill={`url(#${id}-fall)`}
            width={PRINT_W}
            height={PRINT_H}
          />
        </g>
      </g>
    </svg>
  );
}
