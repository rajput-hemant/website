import {
  FOUNTAIN_SPAN,
  fountainKeys,
  keyOf,
} from "@/flavors/press/lib/fountain";
import { VIEW } from "@/flavors/press/lib/scene/views";
import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh } from "three";

import { sceneStore } from "@/lib/scene/store";

import {
  createDamp,
  hoveredKey,
  inks,
  PressView,
  readData,
  themed,
  visibleSize,
  type Fit,
  type ViewWorld,
} from "./kit";

const AIM_Y = 0.16;
const FROM: [number, number, number] = [0, 0.8, 1];
const FIT: Fit = {
  width: 0,
  height: 0.9,
  aim: [0, AIM_Y, 0],
  from: FROM,
  fov: 18,
};
/** The duct's depth (front to back) and height, model units. */
const DEEP = 0.56;
const DEPTH = 0.3;
const UNIT = Math.hypot(FROM[0], FROM[1], FROM[2]);
/** How much nearer the eye the keys on the front lip are than the aim. */
const LIP_NEARER =
  (DEEP / 2) * (FROM[2] / UNIT) + (DEPTH - AIM_Y) * (FROM[1] / UNIT);
/** How many items fill the duct. */
const FULL = 6;

/**
 * The P3 ink fountain across "On press now": a duct of yellow the width of
 * the row, filled a step per current item, with one ink key per slip along
 * its lip, the way a fountain's keys meter the ink for each zone of the
 * sheet. Pointing at or focusing a slip opens its key: the blade lifts and
 * a ribbon of ink runs down to the fountain roller. The duct is built a
 * unit long and stretched to the slot each frame, so its keys stand over
 * the page's numbered key strip at any width. With motion off a key is
 * open at once.
 */
function createFountain(el: HTMLElement | null): ViewWorld {
  const { items } = readData<typeof VIEW.fountain>(el, { items: 0 });
  const keys = fountainKeys(items);
  const m = inks();
  const root = new Group();
  // An open trough: the box without its top face, both sides drawn.
  const trough = new BoxGeometry(1, DEPTH, DEEP).translate(0, DEPTH / 2, 0);
  const top = trough.groups[2];
  const index = trough.index;
  if (top && index) {
    const kept = [...index.array].filter(
      (_, i) => i < top.start || i >= top.start + top.count
    );
    trough.setIndex(kept);
    trough.clearGroups();
  }
  const wall = m.shade.clone();
  wall.side = DoubleSide;
  const duct = new Mesh(trough, wall);
  const level = Math.max(0.08, Math.min(1, items / FULL)) * (DEPTH - 0.02);
  const ink = new Mesh(
    new BoxGeometry(0.99, level, DEEP - 0.04).translate(0, level / 2 + 0.01, 0),
    m.yellow
  );
  // The fountain roller under the lip, which an open key inks.
  const roller = new Mesh(
    new CylinderGeometry(0.06, 0.06, 1, 20)
      .rotateZ(Math.PI / 2)
      .translate(0, -0.1, DEEP / 2 + 0.08),
    m.ink
  );
  const stretched = [duct, ink, roller];
  root.add(duct, ink, roller);

  // A key per slip: a blade on the duct's front lip, hinged at its back
  // edge, with its screw head; and the ribbon of ink it lets down.
  const bladeGeometry = new BoxGeometry(1, 0.025, 0.14).translate(0, 0, 0.07);
  const screwGeometry = new CylinderGeometry(0.03, 0.03, 0.07, 12);
  const ribbonGeometry = new BoxGeometry(1, 1, 0.01).translate(0, -0.5, 0);
  const hinges: Group[] = [];
  const blades: Mesh[] = [];
  const ribbons: Mesh[] = [];
  for (let k = 0; k < keys; k++) {
    const hinge = new Group();
    const blade = new Mesh(bladeGeometry, m.inkSoft);
    const screw = new Mesh(screwGeometry, m.ink);
    screw.position.set(0, 0.045, 0.09);
    hinge.add(blade, screw);
    const ribbon = new Mesh(ribbonGeometry, m.yellow);
    ribbon.scale.y = 0.001;
    ribbon.visible = false;
    hinges.push(hinge);
    blades.push(blade);
    ribbons.push(ribbon);
    root.add(hinge, ribbon);
  }

  const d = createDamp<string>(
    Object.fromEntries(hinges.map((_, k) => [`k${k}`, 0]))
  );
  return {
    root,
    frame(delta) {
      const { width, height } = visibleSize(el, FIT);
      const length = width * FOUNTAIN_SPAN;
      // The keys stand on the front lip, nearer the eye than the aim the
      // view is fitted at: drawn that much closer together, they land over
      // the strip's numbers.
      const distance =
        height / (2 * Math.tan((FIT.fov ?? 26) * (Math.PI / 360)));
      const step = (length * (distance - LIP_NEARER)) / distance / keys;
      const lip = step * keys;
      for (const mesh of stretched) mesh.scale.x = length;
      const key = hoveredKey(sceneStore.getState().hovered, "now");
      const open = key === null ? -1 : keyOf(Number(key), items);
      hinges.forEach((hinge, k) => {
        const name = `k${k}`;
        d.to(name, k === open ? 1 : 0, 0.14, delta);
        const v = d.v[name] ?? 0;
        const x = -lip / 2 + step * (k + 0.5);
        hinge.position.set(x, DEPTH, DEEP / 2);
        hinge.rotation.x = -v * 0.75;
        const blade = blades[k];
        if (blade) blade.scale.x = step - 0.06;
        const ribbon = ribbons[k];
        if (ribbon) {
          // From the lip down past the roller.
          ribbon.position.set(x, DEPTH - 0.01, DEEP / 2 + 0.13);
          ribbon.scale.set(
            Math.max(0.001, step * 0.6),
            Math.max(0.001, v * (DEPTH + 0.22)),
            1
          );
          ribbon.visible = v > 0.01;
        }
      });
      d.end();
    },
    attach: () => themed(() => wall.color.copy(m.shade.color)),
  };
}

export const Fountain = () => (
  <PressView id={VIEW.fountain} fit={FIT} create={createFountain} />
);
