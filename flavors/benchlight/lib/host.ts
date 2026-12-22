/**
 * The site's address as a reader can type it, or null when it is not a
 * public host (a development or preview machine on localhost, a bare IP
 * or a `.local` name): those are never printed.
 */
export function publicHost(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).host;
  } catch {
    return null;
  }
  const name = host.replace(/:\d+$/, "").toLowerCase();
  if (
    name === "localhost" ||
    name.endsWith(".localhost") ||
    name.endsWith(".local") ||
    name === "[::1]" ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(name) ||
    !name.includes(".")
  ) {
    return null;
  }
  return host.replace(/^www\./, "");
}
