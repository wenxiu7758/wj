import { authenticateRequest } from "../../lib/security";

export const onRequestGet: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  if (!context.env.TG_BOT_TOKEN) {
    return Response.json({
      configured: false,
      message: "未配置 TG_BOT_TOKEN 环境变量",
    });
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${context.env.TG_BOT_TOKEN}/getWebhookInfo`
    );
    const data = await res.json();
    return Response.json({ configured: true, info: data });
  } catch (err) {
    return Response.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "查询失败",
      },
      { status: 502 }
    );
  }
};

export const onRequestPost: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims || claims.role !== "admin") {
    return Response.json({ error: "需要管理员权限" }, { status: 403 });
  }

  if (!context.env.TG_BOT_TOKEN) {
    return Response.json(
      { error: "请先在 Cloudflare Pages 环境变量中设置 TG_BOT_TOKEN" },
      { status: 400 }
    );
  }

  const baseUrl = (context.env.BACKEND_URL || "https://8833.cc.cd").replace(
    /\/+$/,
    ""
  );
  const webhookUrl = `${baseUrl}/api/tg/webhook`;

  const payload: Record<string, unknown> = {
    url: webhookUrl,
    allowed_updates: ["message"],
  };
  if (context.env.TG_WEBHOOK_SECRET) {
    payload.secret_token = context.env.TG_WEBHOOK_SECRET;
  }

  const res = await fetch(
    `https://api.telegram.org/bot${context.env.TG_BOT_TOKEN}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  return Response.json({ ok: res.ok, webhookUrl, telegram: data });
};
