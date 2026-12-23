import {
  addressOf,
  formFor,
  glasses,
  glassReadout,
  indexForm,
  indexGlass,
  kindIndex,
  kindNames,
  pad2,
  plateItem,
  type Form,
  type Glass,
  type Plate,
} from "@/flavors/lens/lib/optics";
import {
  encodeForm,
  encodeGlass,
  type PlateView,
} from "@/flavors/lens/lib/scene/plate";
import { spectrumLines } from "@/flavors/lens/lib/spectrum";

import { projectStatusLabels } from "@/lib/data/labels";

/** A project's plate, as the bench shows it: "Plate 03 / 09", its glass, its title. */
export function projectView(plate: Plate, total: number): PlateView {
  return {
    id: plateItem(plate.slug),
    kicker: `Plate ${pad2(plate.n)} / ${pad2(total)}`,
    readout: glassReadout(plate.glass),
    title: plate.title,
    // The cut is in the readouts under the bench; the foot keeps to one line.
    left: `${plate.glass.name} · ${kindNames[plate.kind]}`,
    right: [plate.year, projectStatusLabels[plate.status]]
      .filter((part) => part !== null)
      .join(" · "),
    form: encodeForm(plate.form),
    glass: encodeGlass(plate.glass),
    kind: kindIndex[plate.kind],
    lines: spectrumLines(plate.stack),
    addresses: [addressOf(plate.live), addressOf(plate.github)].filter(
      (address): address is string => address !== undefined
    ),
  };
}

/**
 * A page's own plate: its name as the title under the index glass, or a
 * glass and form of its own. `id` is "page:" and the route, so it never
 * collides with a project's.
 */
export function pageView({
  id,
  kicker,
  title,
  left,
  right,
  glass = indexGlass,
  form = indexForm,
}: {
  id: string;
  kicker: string;
  title: string;
  left: string;
  right: string;
  glass?: Glass;
  form?: Form;
}): PlateView {
  return {
    id: `page:${id}`,
    kicker,
    readout: glassReadout(glass),
    title,
    left,
    right,
    form: encodeForm(form),
    glass: encodeGlass(glass),
    kind: kindIndex.singlet,
  };
}

/** The form and glass a slug would get, for pages that borrow one (a lab trial, a thread). */
export function borrowed(slug: string, status: keyof typeof glasses = "wip") {
  return { form: formFor(slug), glass: glasses[status] };
}
