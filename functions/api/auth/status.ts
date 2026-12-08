import { loadAuthStore } from "../../lib/auth-store";

export const onRequestGet: PagesFunction = async (context) => {
  const store = await loadAuthStore(context.env);
  const envPasswordSet = Boolean(
    context.env.ADMIN_PASSWORD && context.env.ADMIN_PASSWORD.trim().length > 0
  );
  const adminConfigured = envPasswordSet || Boolean(store.adminPasswordHash);

  return Response.json(
    {
      adminConfigured,
      envPasswordOverride: envPasswordSet,
      tgBotConfigured: Boolean(context.env.TG_BOT_TOKEN),
      kvBound: Boolean(context.env.QSON_KV),
      backendUrl: context.env.BACKEND_URL || "https://8833.cc.cd",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
};
