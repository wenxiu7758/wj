import {
  authorizeTelegramUser,
  getEnvAdminIds,
  getEnvAllowedIds,
  isValidTgId,
  loadAuthStore,
  revokeTelegramUser,
  saveAuthStore,
  sendTelegramMessage,
} from "../../lib/auth-store";
import { authenticateRequest } from "../../lib/security";

async function requireAdmin(request: Request, env: PagesEnv) {
  const claims = await authenticateRequest(request, env);
  if (!claims || claims.role !== "admin") return null;
  return claims;
}

export const onRequestGet: PagesFunction = async (context) => {
  const claims = await requireAdmin(context.request, context.env);
  if (!claims) {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  const store = await loadAuthStore(context.env);
  return Response.json({
    envAdmins: getEnvAdminIds(context.env),
    extraAdmins: store.extraAdmins,
    envAllowedUsers: getEnvAllowedIds(context.env),
    users: Object.values(store.users).sort((a, b) =>
      b.addedAt.localeCompare(a.addedAt)
    ),
    keys: Object.values(store.keys).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
    kvBound: Boolean(context.env.QSON_KV),
    tgBotConfigured: Boolean(context.env.TG_BOT_TOKEN),
  });
};

export const onRequestPost: PagesFunction = async (context) => {
  const claims = await requireAdmin(context.request, context.env);
  if (!claims) {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  let body: {
    action?: "authorize_user" | "add_admin" | "remove_admin";
    tgId?: string;
    days?: number | null;
    note?: string;
    notify?: boolean;
  };

  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return Response.json({ error: "请求体无效" }, { status: 400 });
  }

  const tgId = String(body.tgId || "").trim();
  if (!isValidTgId(tgId)) {
    return Response.json(
      { error: "Telegram ID 必须为 5~15 位纯数字" },
      { status: 400 }
    );
  }

  if (body.action === "add_admin") {
    const store = await loadAuthStore(context.env);
    if (!store.extraAdmins.includes(tgId)) {
      store.extraAdmins.push(tgId);
      await saveAuthStore(context.env, store);
    }
    return Response.json({ ok: true, extraAdmins: store.extraAdmins });
  }

  if (body.action === "remove_admin") {
    const store = await loadAuthStore(context.env);
    store.extraAdmins = store.extraAdmins.filter((id) => id !== tgId);
    await saveAuthStore(context.env, store);
    return Response.json({ ok: true, extraAdmins: store.extraAdmins });
  }

  const days =
    typeof body.days === "number" && body.days > 0 ? Math.floor(body.days) : null;
  const user = await authorizeTelegramUser(context.env, {
    tgId,
    days,
    note: body.note || "后台授权",
    addedBy: claims.tgId || "web-admin",
  });

  if (body.notify && context.env.TG_BOT_TOKEN) {
    const expiryText = user.expiresAt
      ? new Date(user.expiresAt).toLocaleString("zh-CN")
      : "永久有效";
    await sendTelegramMessage(
      context.env,
      tgId,
      `✅ <b>QSON助手 APK 已授权</b>\n\n您的 Telegram ID <code>${tgId}</code> 已通过审核。\n有效期：${expiryText}\n访问地址：${context.env.BACKEND_URL || "https://8833.cc.cd"}`
    );
  }

  return Response.json({ ok: true, user });
};

export const onRequestDelete: PagesFunction = async (context) => {
  const claims = await requireAdmin(context.request, context.env);
  if (!claims) {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  const reqUrl = new URL(context.request.url);
  const tgId = String(reqUrl.searchParams.get("tgId") || "").trim();
  if (!isValidTgId(tgId)) {
    return Response.json({ error: "无效的 Telegram ID" }, { status: 400 });
  }

  const removed = await revokeTelegramUser(context.env, tgId);
  return Response.json({ ok: true, removed });
};
