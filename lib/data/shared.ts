import { sanitizeRichText } from "@/lib/safe-href";

import type { RichText } from "./types";

/** Seeded documents use `<type>-<id>` ids; strip that so domain ids match the fallback content. */
export function toDomainId(sanityId: string, type: string): string {
  return sanityId.replace(/^drafts\./, "").replace(new RegExp(`^${type}-`), "");
}

/**
 * Generated Portable Text types differ cosmetically from `@portabletext/react`'s
 * (optional span text); the schema restricts content to what the renderer handles.
 * Link marks go through `safeHref`, since the API can bypass Studio validation.
 */
export function toRichText(value: unknown): RichText {
  return isRichText(value) ? sanitizeRichText(value) : [];
}

/** Any array: the schema, not this check, restricts its blocks (see above). */
function isRichText(value: unknown): value is RichText {
  return Array.isArray(value);
}

export function optional<T>(value: T | null | undefined): T | undefined {
  return value ?? undefined;
}
