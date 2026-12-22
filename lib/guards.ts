/**
 * Narrowing helpers for values that arrive untyped (parsed JSON, CMS
 * payloads, DOM events), so callers narrow instead of asserting a type.
 */

/** A non-null object, read as a bag of unknown fields. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
