/** Hosts a build falls back to when it has no public address. */
const LOCAL =
  /^(localhost|0\.0\.0\.0|\[::1\]|127\.\d+\.\d+\.\d+)$|\.(localhost|local)$/;

/**
 * The site's address as a reader would type it, or null when the build has
 * no public address (the shared env falls back to a local dev URL when
 * `NEXT_PUBLIC_SITE_URL` is unset), so no sheet shows localhost:3000.
 */
export function publicHost(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (LOCAL.test(parsed.hostname)) return null;
  const path = parsed.pathname.replace(/\/$/, "");
  const host = parsed.hostname.replace(/^www\./, "");
  return `${host}${parsed.port ? `:${parsed.port}` : ""}${path}`;
}
