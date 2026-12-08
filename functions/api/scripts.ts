import { requireAuthorizedSession } from "../lib/auth-guard";

interface ScriptEntry {
  id: string;
  filename: string;
}

export const onRequestGet: PagesFunction = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const assetUrl = new URL("/data/scripts.json", context.request.url);
  const res = await context.env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return Response.json({ error: "scripts.json not found" }, { status: 500 });
  }

  const payload = (await res.json()) as { scripts: ScriptEntry[] };
  const reqUrl = new URL(context.request.url);
  const id = reqUrl.searchParams.get("id");

  if (id) {
    const match = payload.scripts.find((s) => s.id === id || s.filename === id);
    if (!match) {
      return Response.json({ error: "Script not found" }, { status: 404 });
    }
    return Response.json(
      { script: match },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return Response.json(payload, {
    headers: { "Cache-Control": "private, no-store" },
  });
};
