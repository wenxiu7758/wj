import {
  appendAuditLog,
  authorizeTelegramUser,
  callTelegramApi,
  checkTelegramAuthorization,
  createAuthKey,
  createAuthKeysBatch,
  getEnvAdminIds,
  isTelegramAdmin,
  isValidTgId,
  loadAuthStore,
  redeemAuthKey,
  revokeTelegramUser,
  saveAuthStore,
  sendTelegramMessage,
  unbindUserDevice,
} from "../../lib/auth-store";
import { timingSafeEqualStr } from "../../lib/security";

interface TgUpdate {
  message?: {
    chat: { id: number; type?: string };
    from?: { id: number; username?: string; first_name?: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    from: { id: number; username?: string; first_name?: string };
    message?: { chat: { id: number }; message_id: number };
    data?: string;
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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

  const backendUrl = context.env.BACKEND_URL || "https://8833.cc.cd";

  // Handle inline button callbacks from admins
  if (update.callback_query) {
    const cb = update.callback_query;
    const actorId = String(cb.from.id);
    const isAdm = await isTelegramAdmin(context.env, actorId);
    if (!isAdm) {
      await callTelegramApi(context.env, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "仅管理员可操作审批按钮",
        show_alert: true,
      });
      return Response.json({ ok: true });
    }

    const [action, targetId] = String(cb.data || "").split(":");
    if (!isValidTgId(targetId || "")) {
      await callTelegramApi(context.env, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "无效的用户 ID",
      });
      return Response.json({ ok: true });
    }

    const store = await loadAuthStore(context.env);
    delete store.pendingRequests[targetId];
    await saveAuthStore(context.env, store);

    let summaryText = "";
    if (action === "approve_perm" || action === "approve_30") {
      const days = action === "approve_30" ? 30 : null;
      await authorizeTelegramUser(context.env, {
        tgId: targetId,
        days,
        note: "Bot 快捷审批",
        addedBy: actorId,
      });
      await appendAuditLog(context.env, {
        action: "approve_apply",
        actor: actorId,
        target: targetId,
        detail: `Bot 按钮审批通过 ${targetId} (${days ? "30天" : "永久"})`,
      });
      await sendTelegramMessage(
        context.env,
        targetId,
        `🎉 您的授权申请已通过！\nTelegram ID：<code>${targetId}</code>\n有效期：${days ? "30 天" : "永久有效"}\n打开 APK 登录即可使用：${backendUrl}`
      );
      summaryText = `✅ 已由管理员 <code>${actorId}</code> 批准 <code>${targetId}</code>（${days ? "30天" : "永久"}）`;
    } else if (action === "reject_apply") {
      await appendAuditLog(context.env, {
        action: "reject_apply",
        actor: actorId,
        target: targetId,
        detail: `Bot 按钮拒绝 ${targetId}`,
      });
      await sendTelegramMessage(
        context.env,
        targetId,
        `⛔ 抱歉，管理员暂未通过您的授权申请（ID：<code>${targetId}</code>）。`
      );
      summaryText = `❌ 已由管理员 <code>${actorId}</code> 拒绝 <code>${targetId}</code> 的申请`;
    }

    await callTelegramApi(context.env, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "处理完成",
    });

    if (cb.message && summaryText) {
      await callTelegramApi(context.env, "editMessageText", {
        chat_id: cb.message.chat.id,
        message_id: cb.message.message_id,
        text: summaryText,
        parse_mode: "HTML",
      });
    }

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
      `<b>QSON助手授权中心</b>\n\n您的 Telegram ID：<code>${senderId}</code>\n当前状态：<b>${statusLabel}</b>\n后端地址：${backendUrl}\n\n• 发送 <code>/apply 备注</code> 一键申请使用权限\n• 发送 <code>/redeem 授权码</code> 绑定卡密\n• 发送 <code>/status</code> 查询当前授权${admin ? "\n• 管理员发送 <code>/help</code> 查看管理指令" : ""}`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/apply") {
    const existing = await checkTelegramAuthorization(context.env, senderId);
    if (existing.authorized) {
      await sendTelegramMessage(
        context.env,
        chatId,
        `✅ 您的 ID <code>${senderId}</code> 已有使用权限，无需重复申请，可直接打开 APK 验证登录。`
      );
      return Response.json({ ok: true });
    }

    const store = await loadAuthStore(context.env);
    const applyNote = parts.slice(1).join(" ").trim() || "申请使用 QSON 助手";
    store.pendingRequests[senderId] = {
      tgId: senderId,
      username: msg.from.username,
      firstName: msg.from.first_name,
      note: applyNote,
      requestedAt: new Date().toISOString(),
    };
    await saveAuthStore(context.env, store);
    await appendAuditLog(context.env, {
      action: "apply_request",
      actor: senderId,
      detail: `提交授权申请：${applyNote}`,
    });

    const admins = Array.from(
      new Set([...getEnvAdminIds(context.env), ...store.extraAdmins])
    );
    const displayUser = escapeHtml(
      [msg.from.first_name, msg.from.username ? `@${msg.from.username}` : ""]
        .filter(Boolean)
        .join(" ") || senderId
    );
    const safeNote = escapeHtml(applyNote);

    const cardMarkup = {
      inline_keyboard: [
        [
          { text: "✅ 通过 (永久)", callback_data: `approve_perm:${senderId}` },
          { text: "📅 通过 (30天)", callback_data: `approve_30:${senderId}` },
        ],
        [{ text: "❌ 拒绝申请", callback_data: `reject_apply:${senderId}` }],
      ],
    };

    for (const admId of admins) {
      await sendTelegramMessage(
        context.env,
        admId,
        `📩 <b>收到新的 APK 授权申请</b>\n\n用户：${displayUser}\nTelegram ID：<code>${senderId}</code>\n申请备注：${safeNote}\n\n请点击下方按钮直接审批：`,
        cardMarkup
      );
    }

    await sendTelegramMessage(
      context.env,
      chatId,
      `📨 已提交授权申请（ID：<code>${senderId}</code>）。\n${admins.length > 0 ? "已通知管理员审核，请留意 Bot 私信结果。" : "管理员可在网页控制台「Telegram 授权」中为您审批。"}`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/status") {
    const status = await checkTelegramAuthorization(context.env, senderId);
    await sendTelegramMessage(
      context.env,
      chatId,
      status.authorized
        ? `✅ Telegram ID <code>${senderId}</code> 已授权。\n${status.user?.expiresAt ? `到期时间：${new Date(status.user.expiresAt).toLocaleString("zh-CN")}` : "有效期：永久"}${status.user?.boundDeviceId ? `\n绑定设备：<code>${escapeHtml(status.user.boundDeviceId)}</code>` : ""}`
        : `⛔ Telegram ID <code>${senderId}</code> 暂未授权。\n可发送 <code>/apply 备注</code> 向管理员申请，或发送 <code>/redeem 授权码</code> 绑定卡密。`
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
    if (result.ok) {
      await appendAuditLog(context.env, {
        action: "redeem_key",
        actor: senderId,
        target: code.toUpperCase(),
        detail: "Bot /redeem 激活授权码",
      });
    }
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
      "<b>用户指令</b>\n/myid — 查看我的 Telegram ID\n/apply [备注] — 一键向管理员申请授权\n/status — 查询授权与设备绑定状态\n/redeem &lt;授权码&gt; — 激活卡密";
    const adminHelp = admin
      ? "\n\n<b>管理员指令</b>\n/allow &lt;ID&gt; [天数] [备注] — 授权用户\n/revoke &lt;ID&gt; — 取消授权\n/unbind &lt;ID&gt; — 解绑该用户的旧手机设备\n/genkey [天数] [备注] — 生成单个授权码\n/batchkey &lt;数量&gt; [天数] [备注] — 批量生成授权码\n/list — 查看已授权用户\n/addadmin &lt;ID&gt; — 添加二级管理员\n/deladmin &lt;ID&gt; — 移除二级管理员"
      : "";
    await sendTelegramMessage(context.env, chatId, userHelp + adminHelp);
    return Response.json({ ok: true });
  }

  if (!admin) {
    await sendTelegramMessage(
      context.env,
      chatId,
      "⛔ 无权限执行管理命令。发送 /myid 获取您的 ID，或发送 /apply 申请使用权限。"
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
    const st = await loadAuthStore(context.env);
    if (st.pendingRequests[targetId]) {
      delete st.pendingRequests[targetId];
      await saveAuthStore(context.env, st);
    }
    await appendAuditLog(context.env, {
      action: "authorize_user",
      actor: senderId,
      target: targetId,
      detail: `Bot /allow 授权 ${targetId}`,
    });

    await sendTelegramMessage(
      context.env,
      chatId,
      `✅ 已授权 Telegram ID <code>${targetId}</code>\n有效期：${user.expiresAt ? new Date(user.expiresAt).toLocaleString("zh-CN") : "永久"}\n备注：${escapeHtml(user.note)}`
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

  if (cmd === "/unbind") {
    const targetId = parts[1] || "";
    if (!isValidTgId(targetId)) {
      await sendTelegramMessage(context.env, chatId, "用法：<code>/unbind 用户TG_ID</code>");
      return Response.json({ ok: true });
    }
    const ok = await unbindUserDevice(context.env, targetId);
    if (ok) {
      await appendAuditLog(context.env, {
        action: "unbind_device",
        actor: senderId,
        target: targetId,
        detail: `Bot /unbind 解绑 ${targetId} 设备`,
      });
      await sendTelegramMessage(
        context.env,
        targetId,
        `🔓 管理员已为您的 ID <code>${targetId}</code> 解绑旧设备，现在可在新手机重新登录。`
      );
    }
    await sendTelegramMessage(
      context.env,
      chatId,
      ok
        ? `🔓 已解绑 <code>${targetId}</code> 的设备绑定。`
        : `未找到用户 <code>${targetId}</code>。`
    );
    return Response.json({ ok: true });
  }

  if (cmd === "/revoke" || cmd === "/del") {
    const targetId = parts[1] || "";
    if (!isValidTgId(targetId)) {
      await sendTelegramMessage(context.env, chatId, "用法：<code>/revoke 用户TG_ID</code>");
      return Response.json({ ok: true });
    }
    const ok = await revokeTelegramUser(context.env, targetId);
    if (ok) {
      await appendAuditLog(context.env, {
        action: "revoke_user",
        actor: senderId,
        target: targetId,
        detail: `Bot /revoke 撤销 ${targetId}`,
      });
    }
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

  if (cmd === "/batchkey") {
    const countNum = Number(parts[1]);
    if (!Number.isFinite(countNum) || countNum < 1) {
      await sendTelegramMessage(
        context.env,
        chatId,
        "用法：<code>/batchkey 数量 [天数] [备注]</code>（单次最多 20 个）"
      );
      return Response.json({ ok: true });
    }
    const count = Math.min(20, Math.floor(countNum));
    const maybeDays = parts[2] ? Number(parts[2]) : NaN;
    const days = Number.isFinite(maybeDays) && maybeDays > 0 ? Math.floor(maybeDays) : null;
    const note = days ? parts.slice(3).join(" ") : parts.slice(2).join(" ");
    const keys = await createAuthKeysBatch(context.env, {
      days,
      note: note || "Bot 批量签发",
      createdBy: senderId,
      count,
    });
    const listText = keys.map((k) => `<code>${k.code}</code>`).join("\n");
    await sendTelegramMessage(
      context.env,
      chatId,
      `🔑 已批量生成 <b>${keys.length}</b> 个授权码（${days ? `${days} 天` : "永久"}）：\n\n${listText}`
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
          `• <code>${u.tgId}</code> (${u.expiresAt ? new Date(u.expiresAt).toLocaleDateString("zh-CN") : "永久"}${u.boundDeviceId ? ` · 设备 ${escapeHtml(u.boundDeviceId.slice(0, 6))}` : ""}) ${escapeHtml(u.note)}`
      )
      .join("\n");
    await sendTelegramMessage(
      context.env,
      chatId,
      `<b>授权列表 (${list.length})</b>\n一机一码：${store.strictDeviceBind ? "已开启" : "已关闭"}\n待审批：${Object.keys(store.pendingRequests).length} 人\n环境管理员：${envAdmins.join(", ") || "无"}\n二级管理员：${store.extraAdmins.join(", ") || "无"}\n\n${preview || "暂无动态授权用户"}`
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
