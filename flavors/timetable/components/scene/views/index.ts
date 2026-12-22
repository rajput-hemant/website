import type { SceneViewId } from "@/flavors/timetable/components/site/scene-view";

import type { SceneViews } from "@/lib/scene/session";

import { createPylon } from "./about";
import { createInfoSign } from "./ask";
import { createSignalHead } from "./board";
import { sceneView } from "./kit";
import { createTotem, createTrain } from "./map";
import { createYearDrum } from "./now";
import { createBogie, createTicket } from "./project";
import { createRoundel } from "./roundel";
import { createStationClock } from "./station";
import { createBufferStop, createLevers, createTurntable } from "./yard";

/** Every in-page view, by its placeholder's `data-scene-view` id. */
export const views = {
  totem: sceneView("totem", createTotem),
  clock: sceneView("clock", createStationClock),
  signal: sceneView("signal", createSignalHead),
  roundel: sceneView("roundel", createRoundel),
  train: sceneView("train", createTrain),
  ticket: sceneView("ticket", createTicket),
  bogie: sceneView("bogie", createBogie),
  pylon: sceneView("pylon", createPylon),
  drum: sceneView("drum", createYearDrum),
  info: sceneView("info", createInfoSign),
  turntable: sceneView("turntable", createTurntable),
  levers: sceneView("levers", createLevers),
  buffer: sceneView("buffer", createBufferStop),
} satisfies Record<SceneViewId, SceneViews[string]>;
