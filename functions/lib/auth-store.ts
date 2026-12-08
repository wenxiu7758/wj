export interface AuthorizedUser {
  tgId: string;
  note: string;
  addedBy: string;
  addedAt: string;
  expiresAt: string | null;
  boundDeviceId?: string;
}

export interface AuthKeyRecord {
  code: string;
  days: number | null;
  note: string;
  createdBy: string;
  createdAt: string;
  usedBy?: string;
  usedAt?: string;
}

export interface PendingApplyRecord {
  tgId: string;
  username?: string;
  firstName?: string;
  note: string;
  requestedAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  target?: string;
  detail: string;
  at: string;
}

export interface AuthStoreState {
  users: Record<string, AuthorizedUser>;
  extraAdmins: string[];
  keys: Record<string, AuthKeyRecord>;
  adminPasswordHash: string | null;
  strictDeviceBind: boolean;
  pendingRequests: Record<string, PendingApplyRecord>;
  auditLogs: AuditLogEntry[];
}

const STORE_KV_KEY = "qson_auth_store_v1";
const OTP_PREFIX = "qson_otp_v1:";

const memoryState: AuthStoreState = {
  users: {},
  extraAdmins: [],
  keys: {},
  adminPasswordHash: null,
  strictDeviceBind: true,
  pendingRequests: {},
  auditLogs: [],
};

const memoryOtp = new Map<string, { code: string; expiresAt: number }>();

function parseCsvIds(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{5,15}$/.test(s));
}

export function isValidTgId(value: string): boolean {
  return /^\d{5,15}$/.test(value.trim());
}

export async function loadAuthStore(env: PagesEnv): Promise<AuthStoreState> {
  if (env.QSON_KV) {
    const saved = await env.QSON_KV.get<Partial<AuthStoreState>>(STORE_KV_KEY, "json");
    if (saved) {
      return {
        users: saved.users || {},
        extraAdmins: saved.extraAdmins || [],
        keys: saved.keys || {},
        adminPasswordHash: saved.adminPasswordHash || null,
        strictDeviceBind: saved.strictDeviceBind !== false,
        pendingRequests: saved.pendingRequests || {},
        auditLogs: saved.auditLogs || [],
      };
    }
  }
  return {
    users: { ...memoryState.users },
    extraAdmins: [...memoryState.extraAdmins],
    keys: { ...memoryState.keys },
    adminPasswordHash: memoryState.adminPasswordHash,
    strictDeviceBind: memoryState.strictDeviceBind,
    pendingRequests: { ...memoryState.pendingRequests },
    auditLogs: [...memoryState.auditLogs],
  };
}

export async function saveAuthStore(
  env: PagesEnv,
  state: AuthStoreState
): Promise<void> {
  memoryState.users = { ...state.users };
  memoryState.extraAdmins = [...state.extraAdmins];
  memoryState.keys = { ...state.keys };
  memoryState.adminPasswordHash = state.adminPasswordHash;
  memoryState.strictDeviceBind = state.strictDeviceBind;
  memoryState.pendingRequests = { ...state.pendingRequests };
  memoryState.auditLogs = state.auditLogs.slice(0, 100);

  if (env.QSON_KV) {
    await env.QSON_KV.put(
      STORE_KV_KEY,
      JSON.stringify({ ...state, auditLogs: state.auditLogs.slice(0, 100) })
    );
  }
}

export async function appendAuditLog(
  env: PagesEnv,
  entry: Omit<AuditLogEntry, "id" | "at">
): Promise<void> {
  const store = await loadAuthStore(env);
  store.auditLogs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    ...entry,
  });
  store.auditLogs = store.auditLogs.slice(0, 100);
  await saveAuthStore(env, store);
}

export function getEnvAdminIds(env: PagesEnv): string[] {
  return parseCsvIds(env.TG_ADMIN_IDS);
}

export function getEnvAllowedIds(env: PagesEnv): string[] {
  return parseCsvIds(env.ALLOWED_TG_IDS);
}

export async function isTelegramAdmin(
  env: PagesEnv,
  tgId: string
): Promise<boolean> {
  const clean = tgId.trim();
  if (!isValidTgId(clean)) return false;
  if (getEnvAdminIds(env).includes(clean)) return true;
  const store = await loadAuthStore(env);
  return store.extraAdmins.includes(clean);
}

export async function checkTelegramAuthorization(
  env: PagesEnv,
  tgId: string
): Promise<{
  authorized: boolean;
  isAdmin: boolean;
  user?: AuthorizedUser;
  reason?: string;
}> {
  const clean = tgId.trim();
  if (!isValidTgId(clean)) {
    return { authorized: false, isAdmin: false, reason: "Telegram ID 格式无效（需为 5~15 位数字）" };
  }

  const isAdmin = await isTelegramAdmin(env, clean);
  if (isAdmin) {
    return {
      authorized: true,
      isAdmin: true,
      user: {
        tgId: clean,
        note: "Telegram 管理员",
        addedBy: "env",
        addedAt: new Date(0).toISOString(),
        expiresAt: null,
      },
    };
  }

  if (getEnvAllowedIds(env).includes(clean)) {
    return {
      authorized: true,
      isAdmin: false,
      user: {
        tgId: clean,
        note: "环境变量白名单",
        addedBy: "env",
        addedAt: new Date(0).toISOString(),
        expiresAt: null,
      },
    };
  }

  const store = await loadAuthStore(env);
  const record = store.users[clean];
  if (!record) {
    return {
      authorized: false,
      isAdmin: false,
      reason: "该 Telegram ID 尚未获得授权，请联系管理员通过 Bot 授权",
    };
  }

  if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
    return {
      authorized: false,
      isAdmin: false,
      user: record,
      reason: "该 Telegram ID 授权已过期，请联系管理员续期",
    };
  }

  return {
    authorized: true,
    isAdmin: false,
    user: record,
  };
}

export async function authorizeTelegramUser(
  env: PagesEnv,
  params: {
    tgId: string;
    days?: number | null;
    note?: string;
    addedBy: string;
    boundDeviceId?: string;
  }
): Promise<AuthorizedUser> {
  const cleanId = params.tgId.trim();
  const store = await loadAuthStore(env);
  const expiresAt =
    params.days && params.days > 0
      ? new Date(Date.now() + params.days * 86400_000).toISOString()
      : null;

  const existing = store.users[cleanId];
  const record: AuthorizedUser = {
    tgId: cleanId,
    note: params.note?.trim() || existing?.note || "Bot 授权用户",
    addedBy: params.addedBy,
    addedAt: new Date().toISOString(),
    expiresAt,
    boundDeviceId: params.boundDeviceId || existing?.boundDeviceId,
  };

  store.users[cleanId] = record;
  await saveAuthStore(env, store);
  return record;
}

export async function unbindUserDevice(
  env: PagesEnv,
  tgId: string
): Promise<boolean> {
  const cleanId = tgId.trim();
  const store = await loadAuthStore(env);
  if (!store.users[cleanId]) return false;
  delete store.users[cleanId].boundDeviceId;
  await saveAuthStore(env, store);
  return true;
}

export async function revokeTelegramUser(
  env: PagesEnv,
  tgId: string
): Promise<boolean> {
  const cleanId = tgId.trim();
  const store = await loadAuthStore(env);
  if (!store.users[cleanId]) return false;
  delete store.users[cleanId];
  await saveAuthStore(env, store);
  return true;
}

export function generateAuthCodeString(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `QSON-${part1}-${part2}`;
}

export async function createAuthKey(
  env: PagesEnv,
  params: { days: number | null; note: string; createdBy: string }
): Promise<AuthKeyRecord> {
  const keys = await createAuthKeysBatch(env, { ...params, count: 1 });
  return keys[0];
}

export async function createAuthKeysBatch(
  env: PagesEnv,
  params: { days: number | null; note: string; createdBy: string; count: number }
): Promise<AuthKeyRecord[]> {
  const store = await loadAuthStore(env);
  const safeCount = Math.min(50, Math.max(1, Math.floor(params.count || 1)));
  const created: AuthKeyRecord[] = [];
  const now = new Date().toISOString();

  for (let i = 0; i < safeCount; i++) {
    let code = generateAuthCodeString();
    while (store.keys[code]) {
      code = generateAuthCodeString();
    }
    const record: AuthKeyRecord = {
      code,
      days: params.days,
      note: params.note.trim() || "Bot 授权码",
      createdBy: params.createdBy,
      createdAt: now,
    };
    store.keys[code] = record;
    created.push(record);
  }
  await saveAuthStore(env, store);
  return created;
}

export async function redeemAuthKey(
  env: PagesEnv,
  code: string,
  tgId: string,
  boundDeviceId?: string
): Promise<{ ok: boolean; user?: AuthorizedUser; error?: string }> {
  const cleanCode = code.trim().toUpperCase();
  const cleanId = tgId.trim();
  if (!isValidTgId(cleanId)) {
    return { ok: false, error: "请先输入有效的 Telegram ID（纯数字）" };
  }

  const store = await loadAuthStore(env);
  const keyRec = store.keys[cleanCode];
  if (!keyRec) {
    return { ok: false, error: "授权码无效或不存在" };
  }
  if (keyRec.usedBy) {
    return { ok: false, error: "该授权码已被使用" };
  }

  keyRec.usedBy = cleanId;
  keyRec.usedAt = new Date().toISOString();
  store.keys[cleanCode] = keyRec;
  await saveAuthStore(env, store);

  const user = await authorizeTelegramUser(env, {
    tgId: cleanId,
    days: keyRec.days,
    note: `${keyRec.note} (${cleanCode})`,
    addedBy: `key:${keyRec.createdBy}`,
    boundDeviceId,
  });

  return { ok: true, user };
}

export async function storeOtpCode(
  env: PagesEnv,
  tgId: string,
  code: string
): Promise<void> {
  const cleanId = tgId.trim();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  memoryOtp.set(cleanId, { code, expiresAt });
  if (env.QSON_KV) {
    await env.QSON_KV.put(
      `${OTP_PREFIX}${cleanId}`,
      JSON.stringify({ code, expiresAt }),
      { expirationTtl: 300 }
    );
  }
}

export async function verifyAndConsumeOtp(
  env: PagesEnv,
  tgId: string,
  code: string
): Promise<boolean> {
  const cleanId = tgId.trim();
  const cleanCode = code.trim();

  if (env.QSON_KV) {
    const saved = await env.QSON_KV.get<{ code: string; expiresAt: number }>(
      `${OTP_PREFIX}${cleanId}`,
      "json"
    );
    if (!saved || saved.expiresAt < Date.now() || saved.code !== cleanCode) {
      return false;
    }
    await env.QSON_KV.delete(`${OTP_PREFIX}${cleanId}`);
    return true;
  }

  const mem = memoryOtp.get(cleanId);
  if (!mem || mem.expiresAt < Date.now() || mem.code !== cleanCode) {
    return false;
  }
  memoryOtp.delete(cleanId);
  return true;
}

export async function sendTelegramMessage(
  env: PagesEnv,
  chatId: string | number,
  text: string,
  replyMarkup?: unknown
): Promise<{ ok: boolean; description?: string }> {
  if (!env.TG_BOT_TOKEN) {
    return { ok: false, description: "TG_BOT_TOKEN not configured" };
  }
  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }
    const res = await fetch(
      `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    return (await res.json()) as { ok: boolean; description?: string };
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function callTelegramApi(
  env: PagesEnv,
  method: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; description?: string }> {
  if (!env.TG_BOT_TOKEN) {
    return { ok: false, description: "TG_BOT_TOKEN not configured" };
  }
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${method}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );
    return (await res.json()) as { ok: boolean; description?: string };
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "Network error",
    };
  }
}
