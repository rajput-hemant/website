import { VIEW } from "@/flavors/press/lib/scene/views";

import type { SceneViews } from "@/lib/scene/session";

import { Books } from "./books";
import { Correction } from "./correction";
import { Flags } from "./flags";
import { Fountain } from "./fountain";
import { Guillotine } from "./guillotine";
import { AccentRoller, Lever } from "./lever";
import { HomeLoupe, ThreadLoupe } from "./loupe";
import { Chase, Target } from "./owner";
import { Pile } from "./pile";
import { Plates } from "./plates";
import { Roller } from "./roller";
import { Signatures } from "./signatures";
import { Ball, Targets } from "./spoiled";
import { Stamp } from "./stamp";
import { Tins } from "./tins";
import { Years } from "./years";

/** Every press view by placeholder id (docs/flavors/press.md, "3D"). */
export const pressViews: SceneViews = {
  [VIEW.loupe]: () => <HomeLoupe />,
  [VIEW.stamp]: () => <Stamp />,
  [VIEW.signatures]: () => <Signatures />,
  [VIEW.roller]: () => <Roller />,
  [VIEW.pile]: () => <Pile />,
  [VIEW.fountain]: () => <Fountain />,
  [VIEW.years]: () => <Years />,
  [VIEW.plates]: () => <Plates />,
  [VIEW.tins]: () => <Tins />,
  [VIEW.books]: () => <Books />,
  [VIEW.guillotine]: () => <Guillotine />,
  [VIEW.flags]: () => <Flags />,
  [VIEW.correction]: () => <Correction />,
  [VIEW.threadLoupe]: () => <ThreadLoupe />,
  [VIEW.lever]: () => <Lever />,
  [VIEW.accentRoller]: () => <AccentRoller />,
  [VIEW.chase]: () => <Chase />,
  [VIEW.target]: () => <Target />,
  [VIEW.ball]: () => <Ball />,
  [VIEW.targets]: () => <Targets />,
};
