/** Suffixes of names that only resolve on a local network or this machine. */
const LOCAL_SUFFIXES = [
  ".localhost",
  ".local",
  ".lan",
  ".home",
  ".internal",
  ".intranet",
  ".corp",
  ".test",
  ".invalid",
  ".example",
  ".home.arpa",
];

/** An IPv4 address that is private, loopback, link-local, shared or unspecified. */
function privateIPv4(host: string): boolean | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const [a = 0, b = 0] = m.slice(1, 3).map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/** An IPv6 literal (bracketed, as a URL gives it) that is loopback, unspecified, unique-local or link-local. */
function privateIPv6(host: string): boolean | null {
  if (!host.startsWith("[")) return null;
  const ip = host.slice(1, -1).toLowerCase();
  if (ip === "::" || ip === "::1") return true;
  if (/^f[cd]/.test(ip) || /^fe[89ab]/.test(ip)) return true;
  // An IPv4 address mapped into IPv6 is judged as IPv4.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (mapped?.[1]) return privateIPv4(mapped[1]) ?? true;
  return /^::ffff:/.test(ip);
}

/**
 * The site's host for print, only when it is a public one: never
 * localhost, a private, loopback or link-local address, or a name that
 * only resolves on a local network (.local, .lan and the like). Null
 * otherwise, so the resume never prints a development address.
 */
export function publicHost(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return null;
  }
  if (!host) return null;
  const v4 = privateIPv4(host);
  if (v4 !== null) return v4 ? null : host;
  const v6 = privateIPv6(host);
  if (v6 !== null) return v6 ? null : host;
  if (host === "localhost" || !host.includes(".")) return null;
  if (LOCAL_SUFFIXES.some((s) => host.endsWith(s))) return null;
  return host;
}
