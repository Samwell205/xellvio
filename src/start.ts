import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

// The dedicated SMS link domain only serves /r/<code> redirects; every other
// path returns a neutral page so recipients never see the main website.
const LINK_HOSTS = new Set(["xlvio.com", "www.xlvio.com"]);
const linkHostMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") ?? url.host).split(",")[0].trim().toLowerCase();
  if (LINK_HOSTS.has(host) && !/^\/r\/[A-Za-z0-9]{4,16}\/?$/.test(url.pathname)) {
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Link unavailable</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:4rem 1rem"><h1>This link is not available</h1><p>If someone sent it to you, ask them for a fresh link.</p></body></html>`,
      { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );
  }
  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/lovable/")) {
    return next();
  }

  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error("[errorMiddleware]", error);
    // Surface real errors as JSON for server-function/API requests so the client mutation
    // can display a useful message instead of trying to parse an HTML error page.
    const url = (request as Request | undefined)?.url ?? "";
    if (url.includes("/_serverFn/") || url.includes("/api/")) {
      const msg = error instanceof Error ? error.message : String(error);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [linkHostMiddleware, errorMiddleware],
}));
