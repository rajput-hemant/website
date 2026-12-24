import type { Sort } from "@/flavors/broadside/lib/case";
import { pad2 } from "@/flavors/broadside/lib/utils";

import { CaseKeys } from "./case-keys";

/**
 * The case: the sorts two or more lines share, as a row of type sorts.
 * Picking one resets the sheet below (its lines stand wide in ink, the rest
 * close up on the width axis), entirely in CSS from the checked radio, so
 * it works before any script and every line stays a link whatever is
 * picked. One tab stop: the arrows pick, and Home and End (case-keys.tsx)
 * go to either end. Each sort's description names its lines. On paper the
 * case goes and every line prints set plain.
 */
export function TypeCase({
  sorts,
  total,
}: {
  sorts: readonly Sort[];
  total: number;
}) {
  if (sorts.length === 0) return null;
  return (
    <CaseKeys>
      <fieldset data-print="hide" className="type-case">
        <legend className="type-case-legend meta text-ink">
          Set the sheet in one sort
        </legend>
        <div className="type-case-row">
          <label className="type-sort">
            <input
              type="radio"
              name="bs-case"
              value=""
              defaultChecked
              className="type-sort-radio case-all"
            />
            <span>Every line</span>
            <span className="type-sort-n figure">
              {pad2(total)}
              <span className="sr-only"> lines</span>
            </span>
          </label>
          {sorts.map((sort) => (
            <label key={sort.key} className="type-sort">
              <input
                type="radio"
                name="bs-case"
                id={`bs-sort-${sort.key}`}
                value={sort.key}
                aria-describedby={`bs-sort-${sort.key}-lines`}
                className="type-sort-radio case-sort"
              />
              <span>{sort.name}</span>
              <span className="type-sort-n figure">
                {pad2(sort.slugs.length)}
                <span className="sr-only"> lines</span>
              </span>
            </label>
          ))}
        </div>
        <div className="sr-only">
          {sorts.map((sort) => (
            <p key={sort.key} id={`bs-sort-${sort.key}-lines`}>
              Set in {sort.name}: {sort.names.join(", ")}.
            </p>
          ))}
        </div>
      </fieldset>
    </CaseKeys>
  );
}
