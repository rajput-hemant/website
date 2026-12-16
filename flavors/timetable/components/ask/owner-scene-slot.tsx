import { SceneSlot } from "@/flavors/timetable/components/site/scene-slot";
import { OWNER_ON_BOARD } from "@/flavors/timetable/lib/board";
import { poses } from "@/flavors/timetable/lib/scene/poses";

import { OwnerBoardPick } from "./owner-board-pick";

const OWNER_OFF_BOARD = "Staff only|Information desk";

/**
 * The /owner indicator. Both boards render on the server; the desk padlock
 * beside it opens once the owner is on duty, which `OwnerBoardPick` chooses
 * on the client. The platform sign around it stays on the server too.
 */
export function OwnerSceneSlot() {
  const size = poses.owner.mini ? "mini" : "header";
  return (
    <OwnerBoardPick
      off={<SceneSlot route="owner" size={size} board={OWNER_OFF_BOARD} />}
      on={<SceneSlot route="owner" size={size} board={OWNER_ON_BOARD} />}
    />
  );
}
