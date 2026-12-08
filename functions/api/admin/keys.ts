import {
  appendAuditLog,
  createAuthKeysBatch,
  loadAuthStore,
  saveAuthStore,
} from "../../lib/auth-store";
import { authenticateRequest } from "../../lib/security";

export const onRequestPost: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  let body: { days?: number | null; note?: string; count?: number };
  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    body = {};
  }

  const days =
    typeof body.days === "number" && body.days > 0 ? Math.floor(body.days) : null;
  const count =
    typeof body.count === "number" && body.count > 1
      ? Math.min(50, Math.floor(body.count))
      : 1;
  const actor = claims.tgId || "web-admin";

  const keys = await createAuthKeysBatch(context.env, {
    days,
    note: body.note || "控制台签发",
    createdBy: actor,
    count,
  });

  await appendAuditLog(context.env, {
    action: "create_keys",
    actor,
    detail: `签发 ${keys.length} 个授权码（${days ? `${days}天` : "永久"}）`,
  });

  return Response.json({ ok: true, key: keys[0], keys });
};

export const onRequestDelete: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  const reqUrl = new URL(context.request.url);
  if (reqUrl.searchParams.get("used") === "1") {
    const store = await loadAuthStore(context.env);
    let cleared = 0;
    for (const [k, rec] of Object.entries(store.keys)) {
      if (rec.usedBy) {
        delete store.keys[k];
        cleared++;
      }
    }
    await saveAuthStore(context.env, store);
    return Response.json({ ok: true, cleared });
  }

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
