import { describe, expect, it } from "vitest";
import { parseRawResponse } from "./infobip-transport.server";

const bytes = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe("direct connection answer parsing", () => {
  it("reads a fixed-length answer", () => {
    const r = parseRawResponse(bytes('HTTP/1.1 200 OK\r\nContent-Length: 11\r\nServer: SMS API\r\n\r\n{"ok":true}'));
    expect(r.status).toBe(200);
    expect(r.headers["server"]).toBe("SMS API");
    expect(text(r.body)).toBe('{"ok":true}');
  });
  it("reads a chunked answer", () => {
    const r = parseRawResponse(bytes('HTTP/1.1 401 Unauthorized\r\nTransfer-Encoding: chunked\r\n\r\n5\r\n{"a":\r\n2\r\n1}\r\n0\r\n\r\n'));
    expect(r.status).toBe(401);
    expect(text(r.body)).toBe('{"a":1}');
  });
  it("refuses a cut-off answer rather than guessing", () => {
    expect(() => parseRawResponse(bytes('HTTP/1.1 200 OK\r\nContent-Length: 50\r\n\r\n{"ok"'))).toThrow();
    expect(() => parseRawResponse(bytes("HTTP/1.1 200 OK\r\nContent-Le"))).toThrow();
  });
});
