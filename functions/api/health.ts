export const onRequestGet: PagesFunction = async (context) => {
  const backendUrl = context.env.BACKEND_URL || "https://8833.cc.cd";
  return Response.json(
    {
      ok: true,
      service: "qson-assistant-backend",
      backendUrl,
      runtime: "cloudflare-pages-functions",
      colo: context.request.cf?.colo || "edge",
      country: context.request.cf?.country || "unknown",
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
};
