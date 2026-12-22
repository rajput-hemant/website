/** A count with its noun, singular for one: `1 trial`, `3 trials`. */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** A note after a link, as its own sentence: " Moved with my manager." */
export function sentence(note: string | undefined): string {
  const text = note?.trim();
  if (!text) return "";
  return ` ${text}${/[.!?]$/.test(text) ? "" : "."}`;
}

/**
 * The site's address as a reader would type it, or null when the build has
 * no public address (the shared env falls back to a local dev URL when
 * `NEXT_PUBLIC_SITE_URL` is unset): a dev host is never printed as the site.
 */
export function publicHost(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "[::1]" ||
    /^127\./.test(host)
  )
    return null;
  return `${host}${parsed.port ? `:${parsed.port}` : ""}${parsed.pathname.replace(/\/$/, "")}`;
}
