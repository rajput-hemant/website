/**
 * The sun print (Now): a sheet of cyanotype paper, exposed by holding it
 * to the sky. Pure, so the server prints the sheet and the binder exposes
 * it by the same numbers.
 */

/** Minutes in the sun for a full exposure. */
export const FULL_MINUTES = 12;

/** How long a hold takes to expose the sheet fully, ms. */
export const HOLD_MS = 2600;

/** What a press (a tap, a key) gives when it is not a hold. */
export const STEP = 0.25;

/** The dose after `ms` more of holding, from `dose`, capped at a full one. */
export const exposed = (dose: number, ms: number) =>
  Math.max(0, Math.min(1, dose + Math.max(0, ms) / HOLD_MS));

/** One step on from `dose`: to the next quarter, never past full. */
export const stepped = (dose: number) =>
  Math.min(1, (Math.floor(dose / STEP + 1e-6) + 1) * STEP);

/** The dose as whole minutes in the sun. */
export const minutesOf = (dose: number) =>
  Math.round(Math.max(0, Math.min(1, dose)) * FULL_MINUTES);

/** How the observer would note the sheet at a dose. */
export function noteOf(dose: number): string {
  const m = minutesOf(dose);
  if (m <= 0) return "Unexposed";
  if (dose >= 1) return `Fixed and washed, ${m} minutes`;
  return m === 1 ? "1 minute in the sun" : `${m} minutes in the sun`;
}
