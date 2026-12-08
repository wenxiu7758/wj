import { checkTelegramAuthorization, loadAuthStore } from "./auth-store";
import { authenticateRequest, type SessionClaims } from "./security";

export async function requireAuthorizedSession(
  request: Request,
  env: PagesEnv
): Promise<
  | { ok: true; claims: SessionClaims }
  | { ok: false; response: Response }
> {
  const claims = await authenticateRequest(request, env);
  if (!claims) {
    return {
      ok: false,
      response: Response.json(
        { error: "未登录或会话已过期，请先完成 Telegram 授权验证" },
        { status: 401 }
      ),
    };
  }

  if (claims.tgId) {
    const auth = await checkTelegramAuthorization(env, claims.tgId);
    if (!auth.authorized) {
      return {
        ok: false,
        response: Response.json(
          { error: auth.reason || "该 Telegram ID 授权已失效" },
          { status: 403 }
        ),
      };
    }

    if (claims.deviceId && !auth.isAdmin) {
      const store = await loadAuthStore(env);
      if (
        store.strictDeviceBind &&
        auth.user?.boundDeviceId !== claims.deviceId
      ) {
        return {
          ok: false,
          response: Response.json(
            { error: "设备绑定已解绑或变更，请重新验证登录" },
            { status: 403 }
          ),
        };
      }
    }
  }

  return { ok: true, claims };
}
