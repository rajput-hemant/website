"use client";

import { SceneSlot } from "@/flavors/timetable/components/site/scene-slot";
import { OWNER_ON_BOARD } from "@/flavors/timetable/lib/board";
import { poses } from "@/flavors/timetable/lib/scene/poses";

import { useOwner } from "@/components/semantic/ask/owner-provider";

/**
 * The /owner indicator. It reads the sign-in state, so the desk padlock
 * beside it opens once the owner is on duty. Only this slot is a client
 * component: the platform sign around it stays on the server.
 */
export function OwnerSceneSlot() {
  const { ready, owner } = useOwner();
  return (
    <SceneSlot
      route="owner"
      size={poses.owner.mini ? "mini" : "header"}
      board={ready && owner ? OWNER_ON_BOARD : "Staff only|Information desk"}
    />
  );
}
