export const onRequest: PagesFunction = async (context) => {
  const origin = context.request.headers.get("Origin");
  const reqOrigin = new URL(context.request.url).origin;
  const allowedOrigins = new Set([reqOrigin, "https://8833.cc.cd"]);
  const allowOrigin = origin && allowedOrigins.has(origin) ? origin : null;

  if (context.request.method === "OPTIONS") {
    const headers: Record<string, string> = {
      "Access-Control-Allow-Methods": "GET, POST, DELETE, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };
    if (allowOrigin) {
      headers["Access-Control-Allow-Origin"] = allowOrigin;
    }
    return new Response(null, { status: 204, headers });
  }

  const response = await context.next();
  const headers = new Headers(response.headers);
  if (allowOrigin) {
    headers.set("Access-Control-Allow-Origin", allowOrigin);
    headers.set("Vary", "Origin");
  }
  headers.set("X-Runtime", "cloudflare-pages-functions");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
