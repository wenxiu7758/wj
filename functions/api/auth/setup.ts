import { loadAuthStore, saveAuthStore } from "../../lib/auth-store";
import { hashPassword, signSessionToken } from "../../lib/security";

export const onRequestPost: PagesFunction = async (context) => {
  if (context.env.ADMIN_PASSWORD && context.env.ADMIN_PASSWORD.trim().length > 0) {
    return Response.json(
      { error: "管理员密码已通过环境变量 ADMIN_PASSWORD 配置，禁止重复初始化" },
      { status: 409 }
    );
  }

  const store = await loadAuthStore(context.env);
  if (store.adminPasswordHash) {
    return Response.json(
      { error: "管理员密码已完成初始化，请直接登录" },
      { status: 409 }
    );
  }

  let body: { password?: string };
  try {
    body = (await context.request.json()) as { password?: string };
  } catch {
    return Response.json({ error: "请求体格式无效" }, { status: 400 });
  }

  const password = String(body.password || "").trim();
  if (password.length < 6) {
    return Response.json(
      { error: "管理员密码长度至少为 6 位" },
      { status: 400 }
    );
  }

  store.adminPasswordHash = await hashPassword(password);
  await saveAuthStore(context.env, store);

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
};
