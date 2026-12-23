/**
 * The site's address as a reader would type it, or null when it is not a
 * public host: localhost and its subdomains, `.local` names, bare IP
 * addresses and single-label machine names are never shown or printed.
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
    name.startsWith("[") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(name) ||
    !name.includes(".")
  ) {
    return null;
  }
  return host.replace(/^www\./, "");
}
