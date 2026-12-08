import { requireAuthorizedSession } from "../lib/auth-guard";

export const onRequest: PagesFunction = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const assetRes = await context.env.ASSETS.fetch(context.request);
  const headers = new Headers(assetRes.headers);
  headers.set("Cache-Control", "private, no-store");
  return new Response(assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers,
  });
};
