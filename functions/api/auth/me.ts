import { checkTelegramAuthorization } from "../../lib/auth-store";
import { authenticateRequest } from "../../lib/security";

export const onRequestGet: PagesFunction = async (context) => {
  const claims = await authenticateRequest(context.request, context.env);
  if (!claims) {
    return Response.json({ authenticated: false }, { status: 401 });
  }

  if (claims.role === "admin" && !claims.tgId) {
    return Response.json({
      authenticated: true,
      role: "admin",
      isAdmin: true,
      tgId: null,
      expiresAt: null,
    });
  }

  if (claims.tgId) {
    const status = await checkTelegramAuthorization(context.env, claims.tgId);
    if (!status.authorized) {
      return Response.json(
        { authenticated: false, error: status.reason || "授权已失效" },
        { status: 403 }
      );
    }
    return Response.json({
      authenticated: true,
      role: status.isAdmin ? "admin" : "user",
      isAdmin: status.isAdmin,
      tgId: claims.tgId,
      expiresAt: status.user?.expiresAt || null,
      note: status.user?.note || null,
    });
  }

  return Response.json({ authenticated: false }, { status: 401 });
};
