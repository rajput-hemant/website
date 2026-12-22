import { isRecord } from "@/lib/guards";
import type { LinkPreviewMap } from "@/lib/link-previews/types";

/** The file is built from typed data (`lib/link-previews/build.ts`); only its shape is checked. */
function isLinkPreviewMap(value: unknown): value is LinkPreviewMap {
  return isRecord(value);
}

let request: Promise<LinkPreviewMap> | null = null;

/** Fetches `/link-previews.json` on first call and shares the result; a failure yields an empty map. */
export function loadLinkPreviews(): Promise<LinkPreviewMap> {
  request ??= fetch("/link-previews.json")
    .then(async (response) => {
      if (response.ok) {
        const data: unknown = await response.json();
        return isLinkPreviewMap(data) ? data : {};
      }
      // Release the unread body, or Chromium keeps the request open.
      await response.body?.cancel();
      return {};
    })
    .catch(() => ({}));
  return request;
}
