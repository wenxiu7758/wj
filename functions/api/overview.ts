export const onRequestGet: PagesFunction = async (context) => {
  const assetUrl = new URL("/data/overview.json", context.request.url);
  const res = await context.env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return Response.json(
      { error: "overview.json not found in static assets" },
      { status: 500 }
    );
  }

  const data = (await res.json()) as Record<string, unknown>;
  return Response.json(
    {
      ...data,
      edge: {
        runtime: "cloudflare-pages-functions",
        colo: context.request.cf?.colo || "edge",
        country: context.request.cf?.country || "unknown",
        githubRepo: context.env.GITHUB_REPO || "wenxiu7758/apk-source",
        backendUrl: context.env.BACKEND_URL || "https://8833.cc.cd",
      },
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    }
  );
};
