import {
  authorizeTelegramUser,
  checkTelegramAuthorization,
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

  if (code) {
    const redeemed = await redeemAuthKey(context.env, code, tgId, deviceId);
    if (!redeemed.ok) {
      return Response.json(
        { error: redeemed.error || "授权码校验失败" },
        { status: 403 }
      );
    }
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

    if (deviceId && !auth.isAdmin) {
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
