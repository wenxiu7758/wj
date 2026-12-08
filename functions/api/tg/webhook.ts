import {
  authorizeTelegramUser,
  checkTelegramAuthorization,
  createAuthKey,
  getEnvAdminIds,
  isTelegramAdmin,
  isValidTgId,
  loadAuthStore,
  redeemAuthKey,
  revokeTelegramUser,
  saveAuthStore,
  sendTelegramMessage,
} from "../../lib/auth-store";
import { timingSafeEqualStr } from "../../lib/security";

interface TgUpdate {
  message?: {
    chat: { id: number; type?: string };
    from?: { id: number; username?: string; first_name?: string };
    text?: string;
  };
}

export const onRequestPost: PagesFunction = async (context) => {
  if (context.env.TG_WEBHOOK_SECRET) {
    const headerSecret =
      context.request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
    if (!timingSafeEqualStr(headerSecret, context.env.TG_WEBHOOK_SECRET)) {
      return Response.json({ error: "Invalid webhook secret" }, { status: 401 });
    }
  }

  let update: TgUpdate;
  try {
    update = (await context.request.json()) as TgUpdate;
  } catch {
    return Response.json({ ok: true });
  }

  const msg = update.message;
  if (!msg || !msg.text || !msg.from) {
    return Response.json({ ok: true });
  }

  const chatId = msg.chat.id;
  const senderId = String(msg.from.id);
  const text = msg.text.trim();
  const parts = text.split(/\s+/);
  const cmd = parts[0].split("@")[0].toLowerCase();
  const backendUrl = context.env.BACKEND_URL || "https://8833.cc.cd";
  const admin = await isTelegramAdmin(context.env, senderId);

  if (cmd === "/start" || cmd === "/myid" || cmd === "/id") {
    const status = await checkTelegramAuthorization(context.env, senderId);
    const statusLabel = status.isAdmin
      ? "管理员（永久权限）"
      : status.authorized
        ? status.user?.expiresAt
          ? `已授权（到期：${new Date(status.user.expiresAt).toLocaleDateString("zh-CN")}）`
          : "已授权（永久有效）"
        : "未授权";

    await sendTelegramMessage(
      context.env,
      chatId,
      `<b>QSON助手授权中心</b>\n\n您的 Telegram ID：<code>${senderId}</code>\n当前状态：<b>${statusLabel}</b>\n后端地址：${backendUrl}\n\n• 发送 <code>/redeem 授权码</code> 绑定卡密\n• 发送 <code>/status</code> 查询当前授权${admin ? "\n• 管理员发送 <code>/help</code> 查看管理指令" : ""}`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/status") {
    const status = await checkTelegramAuthorization(context.env, senderId);
    await sendTelegramMessage(
      context.env,
      chatId,
      status.authorized
        ? `✅ Telegram ID <code>${senderId}</code> 已授权。\n${status.user?.expiresAt ? `到期时间：${new Date(status.user.expiresAt).toLocaleString("zh-CN")}` : "有效期：永久"}`
        : `⛔ Telegram ID <code>${senderId}</code> 暂未授权。\n请联系管理员执行 <code>/allow ${senderId}</code>。`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/redeem") {
    const code = parts[1];
    if (!code) {
      await sendTelegramMessage(
        context.env,
        chatId,
        "用法：<code>/redeem QSON-XXXX-XXXX</code>"
      );
      return Response.json({ ok: true });
    }
    const result = await redeemAuthKey(context.env, code, senderId);
    await sendTelegramMessage(
      context.env,
      chatId,
      result.ok
        ? `✅ 绑定成功！您的 ID <code>${senderId}</code> 已获得授权，现在可以打开 APK 登录使用。\n后端：${backendUrl}`
        : `❌ 绑定失败：${result.error}`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/help") {
    const userHelp =
      "<b>用户指令</b>\n/myid — 查看我的 Telegram ID\n/status — 查询授权状态\n/redeem &lt;授权码&gt; — 激活卡密";
    const adminHelp = admin
      ? "\n\n<b>管理员指令</b>\n/allow &lt;ID&gt; [天数] [备注] — 授权用户\n/revoke &lt;ID&gt; — 取消授权\n/genkey [天数] [备注] — 生成一次性授权码\n/list — 查看已授权用户\n/addadmin &lt;ID&gt; — 添加二级管理员\n/deladmin &lt;ID&gt; — 移除二级管理员"
      : "";
    await sendTelegramMessage(context.env, chatId, userHelp + adminHelp);
    return Response.json({ ok: true });
  }

  if (!admin) {
    await sendTelegramMessage(
      context.env,
      chatId,
      "⛔ 无权限执行管理命令。发送 /myid 获取您的 ID，或发送 /help 查看可用指令。"
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/allow" || cmd === "/add") {
    const targetId = parts[1] || "";
    if (!isValidTgId(targetId)) {
      await sendTelegramMessage(
        context.env,
        chatId,
        "用法：<code>/allow 用户TG_ID [天数] [备注]</code>"
      );
      return Response.json({ ok: true });
    }
    const maybeDays = parts[2] ? Number(parts[2]) : NaN;
    const days = Number.isFinite(maybeDays) && maybeDays > 0 ? Math.floor(maybeDays) : null;
    const note = days ? parts.slice(3).join(" ") : parts.slice(2).join(" ");

    const user = await authorizeTelegramUser(context.env, {
      tgId: targetId,
      days,
      note: note || "Bot 授权",
      addedBy: senderId,
    });

    await sendTelegramMessage(
      context.env,
      chatId,
      `✅ 已授权 Telegram ID <code>${targetId}</code>\n有效期：${user.expiresAt ? new Date(user.expiresAt).toLocaleString("zh-CN") : "永久"}\n备注：${user.note}`
    );
    if (targetId !== senderId) {
      await sendTelegramMessage(
        context.env,
        targetId,
        `🎉 管理员已授权您的 ID <code>${targetId}</code> 使用 QSON助手 APK。\n打开应用输入 ID 即可验证登录：${backendUrl}`
      );
    }
    return Response.json({ ok: true });
  }

  if (cmd === "/revoke" || cmd === "/del") {
    const targetId = parts[1] || "";
    if (!isValidTgId(targetId)) {
      await sendTelegramMessage(context.env, chatId, "用法：<code>/revoke 用户TG_ID</code>");
      return Response.json({ ok: true });
    }
    const ok = await revokeTelegramUser(context.env, targetId);
    await sendTelegramMessage(
      context.env,
      chatId,
      ok
        ? `🗑️ 已撤销 Telegram ID <code>${targetId}</code> 的授权。`
        : `未找到用户 <code>${targetId}</code>。`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/genkey") {
    const maybeDays = parts[1] ? Number(parts[1]) : NaN;
    const days = Number.isFinite(maybeDays) && maybeDays > 0 ? Math.floor(maybeDays) : null;
    const note = days ? parts.slice(2).join(" ") : parts.slice(1).join(" ");
    const key = await createAuthKey(context.env, {
      days,
      note: note || "Bot 签发",
      createdBy: senderId,
    });
    await sendTelegramMessage(
      context.env,
      chatId,
      `🔑 已生成一次性授权码：\n<code>${key.code}</code>\n有效期：${days ? `${days} 天` : "永久"}\n用户可在 APK 登录页输入 ID + 此授权码激活，或向 Bot 发送 <code>/redeem ${key.code}</code>。`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/list") {
    const store = await loadAuthStore(context.env);
    const list = Object.values(store.users);
    const envAdmins = getEnvAdminIds(context.env);
    const preview = list
      .slice(0, 30)
      .map(
        (u) =>
          `• <code>${u.tgId}</code> (${u.expiresAt ? new Date(u.expiresAt).toLocaleDateString("zh-CN") : "永久"}) ${u.note}`
      )
      .join("\n");
    await sendTelegramMessage(
      context.env,
      chatId,
      `<b>授权列表 (${list.length})</b>\n环境管理员：${envAdmins.join(", ") || "无"}\n二级管理员：${store.extraAdmins.join(", ") || "无"}\n\n${preview || "暂无动态授权用户"}`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/addadmin") {
    const targetId = parts[1] || "";
    if (!isValidTgId(targetId)) {
      await sendTelegramMessage(context.env, chatId, "用法：<code>/addadmin 用户TG_ID</code>");
      return Response.json({ ok: true });
    }
    const store = await loadAuthStore(context.env);
    if (!store.extraAdmins.includes(targetId)) {
      store.extraAdmins.push(targetId);
      await saveAuthStore(context.env, store);
    }
    await sendTelegramMessage(
      context.env,
      chatId,
      `✅ 已添加二级管理员：<code>${targetId}</code>`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/deladmin") {
    const targetId = parts[1] || "";
    const store = await loadAuthStore(context.env);
    store.extraAdmins = store.extraAdmins.filter((i) => i !== targetId);
    await saveAuthStore(context.env, store);
    await sendTelegramMessage(
      context.env,
      chatId,
      `🗑️ 已移除二级管理员：<code>${targetId}</code>`
    );
    return Response.json({ ok: true });
  }

  await sendTelegramMessage(
    context.env,
    chatId,
    "未知指令，发送 /help 查看可用指令。"
  );
  return Response.json({ ok: true });
};
