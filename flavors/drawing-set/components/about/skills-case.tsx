import { Schedule } from "@/flavors/drawing-set/components/ui";

import type { SkillGroup } from "@/lib/data/types";

/** A, B, C... the item mark for a row within its group's schedule. */
const mark = (index: number) => String.fromCharCode(65 + (index % 26));

/**
 * Skills as drawing schedules: one table per group, an item mark and the
 * skill, the way a set schedules its door or finish types. Each group is a
 * card in the about drawer; the card names its schedule and scrolls to it.
 * The schedules flow in balanced columns (a long group would otherwise hold
 * its grid row open), each headed by its group's name, at a tighter row
 * pitch than the project register so 38 skills read as one sheet.
 */
export function SkillsSchedule({ groups }: { groups: SkillGroup[] }) {
  return (
    <div data-scene-section className="gap-x-10 sm:columns-2 lg:columns-4">
      {groups.map((group) => (
        <div
          key={group.id}
          id={`skills-${group.id}`}
          data-scene-item={`schedule:${group.id}`}
          data-scene-href={`#skills-${group.id}`}
          data-scene-label={group.title}
          className="mb-10 break-inside-avoid"
        >
          <Schedule
            caption={group.title}
            columns={[
              { key: "mark", label: "Mark", className: "w-12 py-2.5 sm:w-14" },
              { key: "item", label: group.title, className: "py-2.5" },
            ]}
            rows={group.items.map((item, index) => ({
              mark: mark(index),
              item,
            }))}
          />
        </div>
      ))}
    </div>
  );
}
