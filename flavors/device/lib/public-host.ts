/**
 * The site's host for print, or null when it is not a public address
 * (localhost, a loopback or private IP, a `.local` or `.internal` name), so
 * a sheet printed from a preview never carries a URL nobody can open.
 */
export function publicHost(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (!host.includes(".")) return null;
  if (/\.(local|internal|localhost|test|example|invalid)$/.test(host)) {
    return null;
  }
  if (/^\d+(\.\d+){3}$/.test(host) || host.startsWith("[")) return null;
  return host.replace(/^www\./, "");
}
