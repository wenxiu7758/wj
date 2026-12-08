import {
  appendAuditLog,
  authorizeTelegramUser,
  getEnvAdminIds,
  getEnvAllowedIds,
  isValidTgId,
  loadAuthStore,
  revokeTelegramUser,
  saveAuthStore,
  sendTelegramMessage,
  unbindUserDevice,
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
    strictDeviceBind: store.strictDeviceBind,
    pendingRequests: Object.values(store.pendingRequests).sort((a, b) =>
      b.requestedAt.localeCompare(a.requestedAt)
    ),
    auditLogs: store.auditLogs.slice(0, 50),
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
    action?:
      | "authorize_user"
      | "add_admin"
      | "remove_admin"
      | "unbind_device"
      | "toggle_strict_device"
      | "approve_apply"
      | "reject_apply";
    tgId?: string;
    days?: number | null;
    note?: string;
    notify?: boolean;
    enabled?: boolean;
  };

  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return Response.json({ error: "请求体无效" }, { status: 400 });
  }

  const actor = claims.tgId || "web-admin";

  if (body.action === "toggle_strict_device") {
    const store = await loadAuthStore(context.env);
    store.strictDeviceBind = Boolean(body.enabled);
    await saveAuthStore(context.env, store);
    await appendAuditLog(context.env, {
      action: "toggle_strict_device",
      actor,
      detail: store.strictDeviceBind
        ? "开启单设备强制绑定（一机一码）"
        : "关闭单设备强制绑定",
    });
    return Response.json({ ok: true, strictDeviceBind: store.strictDeviceBind });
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
      await appendAuditLog(context.env, {
        action: "add_admin",
        actor,
        target: tgId,
        detail: `委任二级管理员 ${tgId}`,
      });
    }
    return Response.json({ ok: true, extraAdmins: store.extraAdmins });
  }

  if (body.action === "remove_admin") {
    const store = await loadAuthStore(context.env);
    store.extraAdmins = store.extraAdmins.filter((id) => id !== tgId);
    await saveAuthStore(context.env, store);
    await appendAuditLog(context.env, {
      action: "remove_admin",
      actor,
      target: tgId,
      detail: `移除二级管理员 ${tgId}`,
    });
    return Response.json({ ok: true, extraAdmins: store.extraAdmins });
  }

  if (body.action === "unbind_device") {
    const ok = await unbindUserDevice(context.env, tgId);
    if (!ok) {
      return Response.json({ error: "未找到该用户记录" }, { status: 404 });
    }
    await appendAuditLog(context.env, {
      action: "unbind_device",
      actor,
      target: tgId,
      detail: `解绑用户 ${tgId} 的设备硬件标识`,
    });
    if (context.env.TG_BOT_TOKEN) {
      await sendTelegramMessage(
        context.env,
        tgId,
        `🔓 管理员已为您的 ID <code>${tgId}</code> 解绑旧设备，现在可以在新设备上登录使用。`
      );
    }
    return Response.json({ ok: true });
  }

  if (body.action === "reject_apply") {
    const store = await loadAuthStore(context.env);
    delete store.pendingRequests[tgId];
    await saveAuthStore(context.env, store);
    await appendAuditLog(context.env, {
      action: "reject_apply",
      actor,
      target: tgId,
      detail: `拒绝 ${tgId} 的授权申请`,
    });
    if (context.env.TG_BOT_TOKEN) {
      await sendTelegramMessage(
        context.env,
        tgId,
        `⛔ 抱歉，您的 ID <code>${tgId}</code> 授权申请暂未通过。`
      );
    }
    return Response.json({ ok: true });
  }

  const days =
    typeof body.days === "number" && body.days > 0 ? Math.floor(body.days) : null;
  const user = await authorizeTelegramUser(context.env, {
    tgId,
    days,
    note:
      body.note ||
      (body.action === "approve_apply" ? "申请审核通过" : "后台授权"),
    addedBy: actor,
  });

  const storeAfter = await loadAuthStore(context.env);
  if (storeAfter.pendingRequests[tgId]) {
    delete storeAfter.pendingRequests[tgId];
    await saveAuthStore(context.env, storeAfter);
  }

  await appendAuditLog(context.env, {
    action: body.action === "approve_apply" ? "approve_apply" : "authorize_user",
    actor,
    target: tgId,
    detail: `授权 ${tgId}（${days ? `${days}天` : "永久"}）`,
  });

  if ((body.notify || body.action === "approve_apply") && context.env.TG_BOT_TOKEN) {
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
  if (removed) {
    await appendAuditLog(context.env, {
      action: "revoke_user",
      actor: claims.tgId || "web-admin",
      target: tgId,
      detail: `撤销 ${tgId} 授权`,
    });
  }
  return Response.json({ ok: true, removed });
};
