import type { ViewId } from "./poses";
import { poses, views, type Pose } from "./poses";

/**
 * The drawings the product page's poster holds, since a drawing cannot be
 * turned or opened as the 3D unit is: the front view, the unit half opened
 * (for the logic board) and the unit turned over (for the rating plate).
 */
export type PosterView = "front" | "board" | "underside";

export const posterPoses: Record<PosterView, Pose> = {
  front: poses.project,
  board: { ...poses.project, explode: views.board.explode },
  // Back far enough that the whole unit fits the tall stage, as the front does.
  underside: { ...views.underside, distance: 14 },
};

/** The drawing a project page view is shown with when the 3D unit is not live. */
export function posterViewOf(view: ViewId | null): PosterView {
  if (view === "board") return "board";
  if (view === "underside") return "underside";
  return "front";
}
