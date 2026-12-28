/**
 * Guards for server-side fetches of addresses chosen by a user, so the server
 * can never be pointed at internal or private network services.
 */
export function isPublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) {
    return false;
  }
  if (host.includes(":")) return false; // IPv6 literals (incl. ::1, fc00::/7) are not allowed
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false; // link-local + 169.254.169.254 metadata
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a >= 224) return false;
  }
  return true;
}

function isPublicIpv6(address: string): boolean {
  const a = address.toLowerCase();
  if (a === "::" || a === "::1" || a.startsWith("::ffff:") || a.startsWith("64:ff9b:")) return false;
  if (/^f[cd]/.test(a) || /^fe[89ab]/.test(a) || a.startsWith("ff")) return false;
  return true;
}

/**
 * True only when the name is public AND every address it currently resolves
 * to is public, so a public-looking name cannot point at a private network.
 * Fails closed when the lookup cannot be completed.
 */
export async function resolvesToPublicAddress(hostname: string): Promise<boolean> {
  if (!isPublicHostname(hostname)) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  let answers = 0;
  for (const type of ["A", "AAAA"] as const) {
    let json: any;
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return false;
      json = await res.json();
    } catch {
      return false;
    }
    for (const answer of (json?.Answer ?? []) as Array<{ type: number; data: string }>) {
      if (answer.type === 1) { answers++; if (!isPublicHostname(String(answer.data))) return false; }
      if (answer.type === 28) { answers++; if (!isPublicIpv6(String(answer.data))) return false; }
    }
  }
  return answers > 0;
}
