// Connection to the international SMS route. The published runtime's built-in
// fetch reaches a different front door that refuses valid access keys, so on
// that runtime requests go over a direct encrypted connection instead. Outside
// that runtime (tests, local development) plain fetch is used.
export type RouteRequest = { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number };

let socketsModule: any | null | undefined;

async function loadSockets(): Promise<any | null> {
  if (socketsModule !== undefined) return socketsModule;
  try {
    const name = ["cloudflare", "sockets"].join(":");
    const mod: any = await import(/* @vite-ignore */ name);
    socketsModule = typeof mod?.connect === "function" ? mod : null;
  } catch {
    socketsModule = null;
  }
  return socketsModule;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

function indexOfCrlf(buf: Uint8Array, from: number, double: boolean): number {
  for (let i = from; i + (double ? 3 : 1) < buf.length; i++) {
    if (buf[i] === 13 && buf[i + 1] === 10 && (!double || (buf[i + 2] === 13 && buf[i + 3] === 10))) return i;
  }
  return -1;
}

/** Parses a complete HTTP/1.1 response read until the connection closed. */
export function parseRawResponse(raw: Uint8Array): { status: number; headers: Record<string, string>; body: Uint8Array } {
  const split = indexOfCrlf(raw, 0, true);
  if (split < 0) throw new Error("Incomplete answer from the sending route.");
  const head = new TextDecoder().decode(raw.subarray(0, split)).split("\r\n");
  const status = Number(/^HTTP\/1\.[01] (\d{3})/.exec(head[0] ?? "")?.[1] ?? 0);
  if (!status) throw new Error("Unreadable answer from the sending route.");
  const headers: Record<string, string> = {};
  for (const line of head.slice(1)) {
    const i = line.indexOf(":");
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  let body = raw.subarray(split + 4);
  if (/chunked/i.test(headers["transfer-encoding"] ?? "")) {
    const parts: Uint8Array[] = [];
    let at = 0;
    for (;;) {
      const eol = indexOfCrlf(body, at, false);
      if (eol < 0) throw new Error("Incomplete answer from the sending route.");
      const size = parseInt(new TextDecoder().decode(body.subarray(at, eol)).split(";")[0]!.trim(), 16);
      if (!Number.isFinite(size) || size < 0) throw new Error("Unreadable answer from the sending route.");
      if (size === 0) break;
      const start = eol + 2;
      if (start + size > body.length) throw new Error("Incomplete answer from the sending route.");
      parts.push(body.subarray(start, start + size));
      at = start + size + 2;
    }
    body = concat(parts);
  } else if (headers["content-length"] != null) {
    const n = Number(headers["content-length"]);
    if (!Number.isFinite(n) || body.length < n) throw new Error("Incomplete answer from the sending route.");
    body = body.subarray(0, n);
  }
  return { status, headers, body };
}

async function viaSocket(sockets: any, url: URL, init: RouteRequest): Promise<Response> {
  const timeoutMs = init.timeoutMs ?? 10000;
  const socket = sockets.connect({ hostname: url.hostname, port: 443 }, { secureTransport: "on", allowHalfOpen: false });
  let timer: any;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const e: any = new Error("The sending route did not answer in time.");
      e.name = "TimeoutError";
      reject(e);
    }, timeoutMs);
  });
  const work = (async () => {
    const enc = new TextEncoder();
    const body = init.body != null ? enc.encode(init.body) : null;
    const lines = [`${(init.method ?? "GET").toUpperCase()} ${url.pathname}${url.search} HTTP/1.1`, `Host: ${url.hostname}`];
    for (const [k, v] of Object.entries(init.headers ?? {})) {
      if (/[\r\n]/.test(k) || /[\r\n]/.test(v)) throw new Error("Invalid request header.");
      lines.push(`${k}: ${v}`);
    }
    lines.push("Accept-Encoding: identity", "Connection: close");
    if (body) lines.push(`Content-Length: ${body.length}`);
    const head = enc.encode(`${lines.join("\r\n")}\r\n\r\n`);
    const writer = socket.writable.getWriter();
    await writer.write(body ? concat([head, body]) : head);
    writer.releaseLock();
    const reader = socket.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.length;
        if (total > 5_000_000) throw new Error("Answer from the sending route is too large.");
      }
    }
    const parsed = parseRawResponse(concat(chunks));
    const nullBody = parsed.status === 204 || parsed.status === 304 || parsed.status < 200;
    return new Response(nullBody ? null : (parsed.body as unknown as BodyInit), { status: parsed.status, headers: parsed.headers });
  })();
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
    work.catch(() => {});
    try { await socket.close(); } catch { /* already closed */ }
  }
}

/** Which connection the current runtime uses, for the connection check. */
export async function routeTransport(): Promise<"direct" | "fetch"> {
  return (await loadSockets()) ? "direct" : "fetch";
}

/** One request to the international route. Never follows redirects. */
export async function routeRequest(target: string, init: RouteRequest = {}): Promise<Response> {
  const url = new URL(target);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".api.infobip.com")) {
    throw new Error("International sending route is not configured.");
  }
  const sockets = await loadSockets();
  if (sockets) return viaSocket(sockets, url, init);
  return fetch(url.toString(), {
    method: init.method ?? "GET",
    ...(init.headers ? { headers: init.headers } : {}),
    ...(init.body != null ? { body: init.body } : {}),
    redirect: "manual",
    signal: AbortSignal.timeout(init.timeoutMs ?? 10000),
  });
}
