import {
  appendAuditLog,
  authorizeTelegramUser,
  checkTelegramAuthorization,
  isTelegramAdmin,
  isValidTgId,
  loadAuthStore,
  redeemAuthKey,
  verifyAndConsumeOtp,
} from "../../lib/auth-store";
import {
  signSessionToken,
  timingSafeEqualStr,
  verifyPassword,
} from "../../lib/security";

export const onRequestPost: PagesFunction = async (context) => {
  let body: {
    mode?: "telegram" | "admin";
    tgId?: string;
    code?: string;
    otp?: string;
    password?: string;
    deviceId?: string;
  };

  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return Response.json({ error: "请求体格式无效" }, { status: 400 });
  }

  if (body.mode === "admin") {
    const password = String(body.password || "").trim();
    if (!password) {
      return Response.json({ error: "请输入管理员密码" }, { status: 400 });
    }

    const envPass = context.env.ADMIN_PASSWORD?.trim();
    if (envPass) {
      if (!timingSafeEqualStr(password, envPass)) {
        return Response.json({ error: "管理员密码错误" }, { status: 401 });
      }
    } else {
      const store = await loadAuthStore(context.env);
      if (!store.adminPasswordHash) {
        return Response.json(
          { error: "管理员尚未初始化，请先设置管理员密码" },
          { status: 400 }
        );
      }
      const valid = await verifyPassword(password, store.adminPasswordHash);
      if (!valid) {
        return Response.json({ error: "管理员密码错误" }, { status: 401 });
      }
    }

    const token = await signSessionToken(
      { sub: "admin", role: "admin" },
      context.env
    );
    await appendAuditLog(context.env, {
      action: "admin_login",
      actor: "web-admin",
      detail: "管理员密码登录控制台",
    });
    return Response.json({
      ok: true,
      token,
      role: "admin",
      isAdmin: true,
    });
  }

  const tgId = String(body.tgId || "").trim();
  const code = String(body.code || "").trim();
  const otp = String(body.otp || "").trim();
  const deviceId = String(body.deviceId || "").trim() || undefined;

  if (!isValidTgId(tgId)) {
    return Response.json(
      { error: "请输入有效的 Telegram 数字 ID（5~15 位）" },
      { status: 400 }
    );
  }

  const storeSnapshot = await loadAuthStore(context.env);
  const userIsAdmin = await isTelegramAdmin(context.env, tgId);
  const existingBound = storeSnapshot.users[tgId]?.boundDeviceId;

  if (
    !userIsAdmin &&
    storeSnapshot.strictDeviceBind &&
    existingBound &&
    deviceId &&
    existingBound !== deviceId
  ) {
    return Response.json(
      {
        error: `该账号已绑定设备 ${existingBound.slice(0, 8)}...（一机一码保护中），请联系管理员在后台或 Bot 发送 /unbind ${tgId} 解绑后重试`,
      },
      { status: 403 }
    );
  }

  if (code) {
    const redeemed = await redeemAuthKey(context.env, code, tgId, deviceId);
    if (!redeemed.ok) {
      return Response.json(
        { error: redeemed.error || "授权码校验失败" },
        { status: 403 }
      );
    }
    await appendAuditLog(context.env, {
      action: "redeem_key",
      actor: tgId,
      target: code.toUpperCase(),
      detail: deviceId ? `APK 激活授权码 (设备 ${deviceId.slice(0, 8)})` : "网页端激活授权码",
    });
  } else {
    const auth = await checkTelegramAuthorization(context.env, tgId);
    if (!auth.authorized) {
      return Response.json(
        { error: auth.reason || "该 Telegram ID 未获授权" },
        { status: 403 }
      );
    }

    if (context.env.TG_BOT_TOKEN) {
      if (!otp) {
        return Response.json(
          { error: "请先获取并输入 Telegram Bot 发送的 6 位验证码（或使用授权码）" },
          { status: 401 }
        );
      }
      const otpValid = await verifyAndConsumeOtp(context.env, tgId, otp);
      if (!otpValid) {
        return Response.json(
          { error: "验证码错误或已过期" },
          { status: 401 }
        );
      }
    }

    if (deviceId && !auth.isAdmin && !auth.user?.boundDeviceId) {
      await authorizeTelegramUser(context.env, {
        tgId,
        days: auth.user?.expiresAt
          ? Math.max(
              1,
              Math.ceil(
                (new Date(auth.user.expiresAt).getTime() - Date.now()) /
                  86400_000
              )
            )
          : null,
        note: auth.user?.note,
        addedBy: auth.user?.addedBy || "self",
        boundDeviceId: deviceId,
      });
    }

    await appendAuditLog(context.env, {
      action: "user_login",
      actor: tgId,
      detail: deviceId ? `APK 登录 (设备 ${deviceId.slice(0, 8)})` : "网页端登录",
    });
  }

  const finalCheck = await checkTelegramAuthorization(context.env, tgId);
  if (!finalCheck.authorized) {
    return Response.json(
      { error: finalCheck.reason || "授权校验未通过" },
      { status: 403 }
    );
  }

  const role: "admin" | "user" = finalCheck.isAdmin ? "admin" : "user";
  const token = await signSessionToken(
    { sub: tgId, role, tgId, deviceId },
    context.env
  );

  return Response.json({
    ok: true,
    token,
    role,
    isAdmin: finalCheck.isAdmin,
    tgId,
    expiresAt: finalCheck.user?.expiresAt || null,
    note: finalCheck.user?.note || null,
  });
};
