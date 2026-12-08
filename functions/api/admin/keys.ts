import {
  createAuthKey,
  loadAuthStore,
  saveAuthStore,
} from "../../lib/auth-store";
import { authenticateRequest } from "../../lib/security";

export const onRequestPost: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  let body: { days?: number | null; note?: string };
  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    body = {};
  }

  const days =
    typeof body.days === "number" && body.days > 0 ? Math.floor(body.days) : null;
  const key = await createAuthKey(context.env, {
    days,
    note: body.note || "控制台签发",
    createdBy: claims.tgId || "web-admin",
  });

  return Response.json({ ok: true, key });
};

export const onRequestDelete: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  const reqUrl = new URL(context.request.url);
  const code = String(reqUrl.searchParams.get("code") || "").trim().toUpperCase();
  if (!code) {
    return Response.json({ error: "缺少授权码" }, { status: 400 });
  }

  const store = await loadAuthStore(context.env);
  if (store.keys[code]) {
    delete store.keys[code];
    await saveAuthStore(context.env, store);
  }
  return Response.json({ ok: true });
};
