import { requireAuthorizedSession } from "../../lib/auth-guard";

export const onRequestGet: PagesFunction<PagesEnv, "id"> = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const id = String(context.params.id || "");
  if (!/^m\d{3}$/.test(id)) {
    return Response.json({ error: "Invalid module ID" }, { status: 400 });
  }

  const reqUrl = new URL(context.request.url);
  const download = reqUrl.searchParams.get("download") === "1";

  if (download) {
    const zipUrl = new URL(`/data/spoof-zips/${id}.zip`, context.request.url);
    const zipRes = await context.env.ASSETS.fetch(zipUrl);
    if (!zipRes.ok) {
      return Response.json({ error: "Module archive not found" }, { status: 404 });
    }
    return new Response(zipRes.body, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${id}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const jsonUrl = new URL(`/data/spoof/${id}.json`, context.request.url);
  const jsonRes = await context.env.ASSETS.fetch(jsonUrl);
  if (!jsonRes.ok) {
    return Response.json({ error: "Module metadata not found" }, { status: 404 });
  }

  const data = await jsonRes.json();
  return Response.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
};
