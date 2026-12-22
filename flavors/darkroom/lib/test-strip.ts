/** A test strip is stepped in at least five exposures, lightest to darkest. */
export const STRIP_STEPS = 5;

/**
 * The steps on a project's test strip: its sections first, then the parts
 * of the page that follow them (the work prints, the back of the print, the
 * strip it was cut from) until there are five. A page with fewer parts than
 * that leaves the last steps as unexposed paper; nothing is made up to fill
 * them. Five or more sections are all printed, and nothing else.
 */
export function testStrip<T>(
  sections: readonly T[],
  parts: readonly T[]
): { steps: T[]; unexposed: number } {
  const steps =
    sections.length >= STRIP_STEPS
      ? [...sections]
      : [...sections, ...parts].slice(0, STRIP_STEPS);
  return { steps, unexposed: Math.max(0, STRIP_STEPS - steps.length) };
}
