/** Hosts a build falls back to when it has no public address. */
const LOCAL =
  /^(localhost|0\.0\.0\.0|\[::1\]|127\.\d+\.\d+\.\d+)$|\.(localhost|local)$/;

/**
 * The site's address as a reader would type it, for the slug lines, or null
 * when the build has no public address (the shared env falls back to a local
 * dev URL when `NEXT_PUBLIC_SITE_URL` is unset): a proof never ships with
 * LOCALHOST:3000 in its margin.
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
  return `${parsed.hostname}${parsed.port ? `:${parsed.port}` : ""}${path}`;
}
