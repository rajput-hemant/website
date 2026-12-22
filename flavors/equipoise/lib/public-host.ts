/**
 * The site's host, for print, only when it is a public one: never
 * localhost, a loopback or private address, or a `.local` name.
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
    !name ||
    name === "localhost" ||
    name.endsWith(".localhost") ||
    name.endsWith(".local") ||
    name === "[::1]" ||
    /^127\./.test(name) ||
    /^10\./.test(name) ||
    /^192\.168\./.test(name) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(name) ||
    name === "0.0.0.0"
  ) {
    return null;
  }
  return host.replace(/^www\./, "");
}
