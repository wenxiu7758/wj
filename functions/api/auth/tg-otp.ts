import {
  checkTelegramAuthorization,
  isValidTgId,
  sendTelegramMessage,
  storeOtpCode,
} from "../../lib/auth-store";

export const onRequestPost: PagesFunction = async (context) => {
  let body: { tgId?: string };
  try {
    body = (await context.request.json()) as { tgId?: string };
  } catch {
    return Response.json({ error: "请求格式错误" }, { status: 400 });
  }

  const tgId = String(body.tgId || "").trim();
  if (!isValidTgId(tgId)) {
    return Response.json(
      { error: "请输入有效的 Telegram 数字 ID（5~15 位）" },
      { status: 400 }
    );
  }

  const auth = await checkTelegramAuthorization(context.env, tgId);
  if (!auth.authorized) {
    return Response.json(
      { error: auth.reason || "该 Telegram ID 未获得授权" },
      { status: 403 }
    );
  }

  if (!context.env.TG_BOT_TOKEN) {
    return Response.json(
      {
        error: "后端尚未配置 TG_BOT_TOKEN，请改用管理员签发的授权码或配置 Bot Token",
      },
      { status: 400 }
    );
  }

  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const otp = String(100000 + (bytes[0] % 900000));
  await storeOtpCode(context.env, tgId, otp);

  const sent = await sendTelegramMessage(
    context.env,
    tgId,
    `🔐 <b>QSON助手登录验证码</b>\n\n您的验证码：<code>${otp}</code>\n有效期 5 分钟，请勿转发给他人。`
  );

  if (!sent.ok) {
    return Response.json(
      {
        error: `发送验证码失败（请确保您已在 Telegram 中向 Bot 发送过 /start）：${sent.description || "unknown"}`,
      },
      { status: 502 }
    );
  }

  return Response.json({ ok: true, message: "验证码已通过 Telegram Bot 发送" });
};
