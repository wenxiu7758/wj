import type { RepoEntry, ZipEntryDetail } from "./apk-reader";
import {
  arrayBufferToBase64,
  isApkClient,
  saveBlobViaApk,
} from "./apk-bridge";

export interface SpoofArchivePayload {
  id: string;
  sizeBytes: number;
  entries: ZipEntryDetail[];
}

export interface FileDataPayload {
  path: string;
  name: string;
  size: number;
  ext: string;
  isBinary: boolean;
  content: string | null;
  truncated: boolean;
}

export interface AuthStatusPayload {
  adminConfigured: boolean;
  envPasswordOverride: boolean;
  tgBotConfigured: boolean;
  kvBound: boolean;
  backendUrl: string;
  previewMode?: boolean;
}

export interface SessionInfo {
  authenticated: boolean;
  role: "admin" | "user";
  isAdmin: boolean;
  tgId: string | null;
  expiresAt: string | null;
  note?: string | null;
  boundDeviceId?: string | null;
  previewMode?: boolean;
}

export interface AuthorizedUserRecord {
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
  note?: string;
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

export interface AdminUsersPayload {
  envAdmins: string[];
  extraAdmins: string[];
  envAllowedUsers: string[];
  users: AuthorizedUserRecord[];
  keys: AuthKeyRecord[];
  strictDeviceBind: boolean;
  pendingRequests: PendingApplyRecord[];
  auditLogs: AuditLogEntry[];
  kvBound: boolean;
  tgBotConfigured: boolean;
}

export interface WebhookInfoPayload {
  configured: boolean;
  message?: string;
  info?: {
    ok?: boolean;
    result?: {
      url?: string;
      pending_update_count?: number;
      last_error_message?: string;
    };
  };
  error?: string;
}

interface StaticFileIndex {
  dirs: Record<string, Array<RepoEntry & { isBinary?: boolean; truncated?: boolean }>>;
  files: Array<RepoEntry & { isBinary?: boolean; truncated?: boolean }>;
}

let memoryToken: string | null = null;
let isPreviewMode = false;
let cachedIndex: StaticFileIndex | null = null;

// In-memory state used ONLY in local `next dev` preview where Cloudflare Functions are absent
const previewStore: {
  adminConfigured: boolean;
  adminPass: string | null;
  extraAdmins: string[];
  users: Record<string, AuthorizedUserRecord>;
  keys: Record<string, AuthKeyRecord>;
  strictDeviceBind: boolean;
  pendingRequests: Record<string, PendingApplyRecord>;
  auditLogs: AuditLogEntry[];
} = {
  adminConfigured: false,
  adminPass: null,
  extraAdmins: [],
  users: {},
  keys: {},
  strictDeviceBind: true,
  pendingRequests: {},
  auditLogs: [],
};

function pushPreviewAudit(entry: Omit<AuditLogEntry, "id" | "at">) {
  previewStore.auditLogs.unshift({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    ...entry,
  });
  if (previewStore.auditLogs.length > 50) {
    previewStore.auditLogs = previewStore.auditLogs.slice(0, 50);
  }
}

export function setSessionToken(token: string | null) {
  memoryToken = token;
}

export function getSessionToken(): string | null {
  return memoryToken;
}

export function getIsPreviewMode(): boolean {
  return isPreviewMode;
}

function authHeaders(extra?: Record<string, string>): HeadersInit {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  return headers;
}

async function parseJsonSafe<T>(res: Response): Promise<T & { error?: string }> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T & { error?: string };
  } catch {
    throw new Error(`服务返回非 JSON 响应 (${res.status})`);
  }
}

export async function getAuthStatus(): Promise<AuthStatusPayload> {
  try {
    const res = await fetch("/api/auth/status", { cache: "no-store" });
    if (res.ok) {
      isPreviewMode = false;
      return await res.json();
    }
    if (res.status === 404) {
      isPreviewMode = true;
      return {
        adminConfigured: previewStore.adminConfigured,
        envPasswordOverride: false,
        tgBotConfigured: false,
        kvBound: false,
        backendUrl: "https://8833.cc.cd",
        previewMode: true,
      };
    }
  } catch {
    // network error
  }
  isPreviewMode = true;
  return {
    adminConfigured: previewStore.adminConfigured,
    envPasswordOverride: false,
    tgBotConfigured: false,
    kvBound: false,
    backendUrl: "https://8833.cc.cd",
    previewMode: true,
  };
}

export async function setupAdminPassword(password: string): Promise<SessionInfo> {
  if (isPreviewMode) {
    if (password.trim().length < 6) {
      throw new Error("管理员密码长度至少为 6 位");
    }
    previewStore.adminConfigured = true;
    previewStore.adminPass = password.trim();
    memoryToken = "preview-admin-token";
    return {
      authenticated: true,
      role: "admin",
      isAdmin: true,
      tgId: null,
      expiresAt: null,
      previewMode: true,
    };
  }

  const res = await fetch("/api/auth/setup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    token?: string;
    role?: "admin" | "user";
    isAdmin?: boolean;
  }>(res);
  if (!res.ok || !data.token) {
    throw new Error(data.error || "管理员初始化失败");
  }
  memoryToken = data.token;
  return {
    authenticated: true,
    role: "admin",
    isAdmin: true,
    tgId: null,
    expiresAt: null,
  };
}

export async function sendTelegramOtp(tgId: string): Promise<string> {
  if (isPreviewMode) {
    throw new Error("本地预览环境未连接 Telegram Bot，请先用管理员模式生成授权码或切换体验");
  }
  const res = await fetch("/api/auth/tg-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tgId }),
  });
  const data = await parseJsonSafe<{ ok?: boolean; message?: string }>(res);
  if (!res.ok) {
    throw new Error(data.error || "发送验证码失败");
  }
  return data.message || "验证码已发送至您的 Telegram";
}

export async function verifyLogin(payload: {
  mode: "admin" | "telegram";
  password?: string;
  tgId?: string;
  otp?: string;
  code?: string;
  deviceId?: string;
}): Promise<SessionInfo> {
  if (isPreviewMode) {
    if (payload.mode === "admin") {
      if (!previewStore.adminConfigured || payload.password !== previewStore.adminPass) {
        throw new Error("管理员密码错误");
      }
      memoryToken = "preview-admin-token";
      return {
        authenticated: true,
        role: "admin",
        isAdmin: true,
        tgId: null,
        expiresAt: null,
        previewMode: true,
      };
    }

    const tgId = (payload.tgId || "").trim();
    if (!/^\d{5,15}$/.test(tgId)) {
      throw new Error("请输入有效的 Telegram 数字 ID（5~15 位）");
    }
    const existingUser = previewStore.users[tgId];
    const isAdm = previewStore.extraAdmins.includes(tgId);
    const code = (payload.code || "").trim().toUpperCase();
    if (code) {
      const keyRec = previewStore.keys[code];
      if (!keyRec || keyRec.usedBy) {
        throw new Error("授权码无效或已被使用");
      }
      if (
        previewStore.strictDeviceBind &&
        !isAdm &&
        existingUser?.boundDeviceId &&
        payload.deviceId &&
        existingUser.boundDeviceId !== payload.deviceId
      ) {
        throw new Error("此 Telegram ID 已绑定其他手机，请联系管理员解绑");
      }
      keyRec.usedBy = tgId;
      keyRec.usedAt = new Date().toISOString();
      previewStore.users[tgId] = {
        tgId,
        note: `${keyRec.note} (${code})`,
        addedBy: "key",
        addedAt: new Date().toISOString(),
        expiresAt: keyRec.days
          ? new Date(Date.now() + keyRec.days * 86400_000).toISOString()
          : null,
        boundDeviceId: payload.deviceId || existingUser?.boundDeviceId,
      };
      pushPreviewAudit({
        action: "redeem_key",
        actor: tgId,
        target: tgId,
        detail: `使用授权码 ${code} 激活`,
      });
    } else if (!existingUser && !isAdm) {
      throw new Error("本地预览中该 ID 尚未授权，请先切到「管理员登录」初始化并授权该 ID");
    } else if (
      previewStore.strictDeviceBind &&
      !isAdm &&
      existingUser?.boundDeviceId &&
      payload.deviceId &&
      existingUser.boundDeviceId !== payload.deviceId
    ) {
      throw new Error("此账号已绑定其他手机设备，请联系管理员在后台解绑");
    } else if (existingUser && payload.deviceId && !existingUser.boundDeviceId) {
      existingUser.boundDeviceId = payload.deviceId;
    }

    memoryToken = `preview-tg:${tgId}`;
    return {
      authenticated: true,
      role: isAdm ? "admin" : "user",
      isAdmin: isAdm,
      tgId,
      expiresAt: previewStore.users[tgId]?.expiresAt || null,
      note: previewStore.users[tgId]?.note || null,
      boundDeviceId: previewStore.users[tgId]?.boundDeviceId || null,
      previewMode: true,
    };
  }

  const res = await fetch("/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    token?: string;
    role?: "admin" | "user";
    isAdmin?: boolean;
    tgId?: string;
    expiresAt?: string | null;
    note?: string | null;
    boundDeviceId?: string | null;
  }>(res);
  if (!res.ok || !data.token) {
    throw new Error(data.error || "验证失败");
  }
  memoryToken = data.token;
  return {
    authenticated: true,
    role: data.role || "user",
    isAdmin: Boolean(data.isAdmin),
    tgId: data.tgId || null,
    expiresAt: data.expiresAt || null,
    note: data.note || null,
    boundDeviceId: data.boundDeviceId || null,
  };
}

export async function refreshSessionMe(): Promise<SessionInfo | null> {
  if (!memoryToken) return null;
  if (isPreviewMode) {
    if (memoryToken === "preview-admin-token") {
      return {
        authenticated: true,
        role: "admin",
        isAdmin: true,
        tgId: null,
        expiresAt: null,
        previewMode: true,
      };
    }
    const tgId = memoryToken.replace("preview-tg:", "");
    const user = previewStore.users[tgId];
    const isAdm = previewStore.extraAdmins.includes(tgId);
    if (!user && !isAdm) return null;
    return {
      authenticated: true,
      role: isAdm ? "admin" : "user",
      isAdmin: isAdm,
      tgId,
      expiresAt: user?.expiresAt || null,
      note: user?.note || null,
      previewMode: true,
    };
  }

  const res = await fetch("/api/auth/me", {
    headers: authHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    memoryToken = null;
    return null;
  }
  return await res.json();
}

export async function fetchAdminUsers(): Promise<AdminUsersPayload> {
  if (isPreviewMode) {
    return {
      envAdmins: [],
      extraAdmins: [...previewStore.extraAdmins],
      envAllowedUsers: [],
      users: Object.values(previewStore.users).sort((a, b) =>
        b.addedAt.localeCompare(a.addedAt)
      ),
      keys: Object.values(previewStore.keys).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      strictDeviceBind: previewStore.strictDeviceBind,
      pendingRequests: Object.values(previewStore.pendingRequests).sort((a, b) =>
        b.requestedAt.localeCompare(a.requestedAt)
      ),
      auditLogs: [...previewStore.auditLogs],
      kvBound: false,
      tgBotConfigured: false,
    };
  }

  const res = await fetch("/api/admin/users", {
    headers: authHeaders(),
    cache: "no-store",
  });
  const data = await parseJsonSafe<AdminUsersPayload>(res);
  if (!res.ok) throw new Error(data.error || "读取授权列表失败");
  return data;
}

export async function authorizeUser(params: {
  action?: "authorize_user" | "add_admin" | "remove_admin";
  tgId: string;
  days?: number | null;
  note?: string;
  notify?: boolean;
}): Promise<void> {
  if (isPreviewMode) {
    const id = params.tgId.trim();
    if (!/^\d{5,15}$/.test(id)) throw new Error("Telegram ID 必须为 5~15 位纯数字");
    if (params.action === "add_admin") {
      if (!previewStore.extraAdmins.includes(id)) previewStore.extraAdmins.push(id);
      pushPreviewAudit({
        action: "add_admin",
        actor: "preview-admin",
        target: id,
        detail: `委任二级管理员 ${id}`,
      });
      return;
    }
    if (params.action === "remove_admin") {
      previewStore.extraAdmins = previewStore.extraAdmins.filter((x) => x !== id);
      pushPreviewAudit({
        action: "remove_admin",
        actor: "preview-admin",
        target: id,
        detail: `移除二级管理员 ${id}`,
      });
      return;
    }
    const existing = previewStore.users[id];
    previewStore.users[id] = {
      tgId: id,
      note: params.note?.trim() || "后台授权",
      addedBy: "preview-admin",
      addedAt: new Date().toISOString(),
      expiresAt:
        params.days && params.days > 0
          ? new Date(Date.now() + params.days * 86400_000).toISOString()
          : null,
      boundDeviceId: existing?.boundDeviceId,
    };
    pushPreviewAudit({
      action: "authorize_user",
      actor: "preview-admin",
      target: id,
      detail: `授权 ${id}（${params.days ? `${params.days}天` : "永久"}）`,
    });
    return;
  }

  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonSafe<{ ok?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "操作失败");
}

export async function revokeUser(tgId: string): Promise<void> {
  if (isPreviewMode) {
    delete previewStore.users[tgId.trim()];
    pushPreviewAudit({
      action: "revoke_user",
      actor: "preview-admin",
      target: tgId.trim(),
      detail: `撤销 ${tgId.trim()} 授权`,
    });
    return;
  }
  const res = await fetch(
    `/api/admin/users?tgId=${encodeURIComponent(tgId)}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );
  const data = await parseJsonSafe<{ ok?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "撤销授权失败");
}

export async function unbindUserDeviceApi(tgId: string): Promise<void> {
  if (isPreviewMode) {
    const rec = previewStore.users[tgId.trim()];
    if (!rec) throw new Error("未找到该用户记录");
    delete rec.boundDeviceId;
    pushPreviewAudit({
      action: "unbind_device",
      actor: "preview-admin",
      target: tgId.trim(),
      detail: `解绑用户 ${tgId.trim()} 设备`,
    });
    return;
  }
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "unbind_device", tgId }),
  });
  const data = await parseJsonSafe<{ ok?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "解绑设备失败");
}

export async function toggleStrictDeviceBindApi(enabled: boolean): Promise<boolean> {
  if (isPreviewMode) {
    previewStore.strictDeviceBind = enabled;
    pushPreviewAudit({
      action: "toggle_strict_device",
      actor: "preview-admin",
      detail: enabled ? "开启一机一码强制绑定" : "关闭一机一码强制绑定",
    });
    return enabled;
  }
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "toggle_strict_device", enabled }),
  });
  const data = await parseJsonSafe<{ ok?: boolean; strictDeviceBind?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "切换设备绑定策略失败");
  return Boolean(data.strictDeviceBind);
}

export async function reviewPendingApplyApi(
  tgId: string,
  decision: "approve" | "reject",
  days?: number | null
): Promise<void> {
  if (isPreviewMode) {
    const req = previewStore.pendingRequests[tgId];
    delete previewStore.pendingRequests[tgId];
    if (decision === "approve") {
      previewStore.users[tgId] = {
        tgId,
        note: req?.note || "申请审核通过",
        addedBy: "preview-admin",
        addedAt: new Date().toISOString(),
        expiresAt: days && days > 0 ? new Date(Date.now() + days * 86400_000).toISOString() : null,
      };
    }
    pushPreviewAudit({
      action: decision === "approve" ? "approve_apply" : "reject_apply",
      actor: "preview-admin",
      target: tgId,
      detail: decision === "approve" ? `通过 ${tgId} 申请` : `拒绝 ${tgId} 申请`,
    });
    return;
  }
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      action: decision === "approve" ? "approve_apply" : "reject_apply",
      tgId,
      days: days ?? null,
    }),
  });
  const data = await parseJsonSafe<{ ok?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "审批操作失败");
}

export async function createAuthKeyApi(params: {
  days: number | null;
  note: string;
  count?: number;
}): Promise<{ key: AuthKeyRecord; keys: AuthKeyRecord[] }> {
  if (isPreviewMode) {
    const count = Math.min(50, Math.max(1, params.count || 1));
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const pick = () =>
      Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    const created: AuthKeyRecord[] = [];
    for (let i = 0; i < count; i++) {
      const code = `QSON-${pick()}-${pick()}`;
      const rec: AuthKeyRecord = {
        code,
        days: params.days,
        note: params.note.trim() || "控制台签发",
        createdBy: "preview-admin",
        createdAt: new Date().toISOString(),
      };
      previewStore.keys[code] = rec;
      created.push(rec);
    }
    pushPreviewAudit({
      action: "create_keys",
      actor: "preview-admin",
      detail: `签发 ${created.length} 个授权码`,
    });
    return { key: created[0], keys: created };
  }

  const res = await fetch("/api/admin/keys", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(params),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    key: AuthKeyRecord;
    keys?: AuthKeyRecord[];
  }>(res);
  if (!res.ok || !data.key) throw new Error(data.error || "生成授权码失败");
  return { key: data.key, keys: data.keys || [data.key] };
}

export async function deleteAuthKeyApi(code: string): Promise<void> {
  if (isPreviewMode) {
    delete previewStore.keys[code];
    return;
  }
  const res = await fetch(
    `/api/admin/keys?code=${encodeURIComponent(code)}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );
  const data = await parseJsonSafe<{ ok?: boolean }>(res);
  if (!res.ok) throw new Error(data.error || "删除授权码失败");
}

export async function clearUsedAuthKeysApi(): Promise<number> {
  if (isPreviewMode) {
    let cleared = 0;
    for (const [k, rec] of Object.entries(previewStore.keys)) {
      if (rec.usedBy) {
        delete previewStore.keys[k];
        cleared++;
      }
    }
    return cleared;
  }
  const res = await fetch("/api/admin/keys?used=1", {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await parseJsonSafe<{ ok?: boolean; cleared?: number }>(res);
  if (!res.ok) throw new Error(data.error || "清理已使用授权码失败");
  return data.cleared || 0;
}

export async function fetchWebhookInfo(): Promise<WebhookInfoPayload> {
  if (isPreviewMode) {
    return {
      configured: false,
      message: "本地预览模式不提供 Bot Token；部署至 Cloudflare Pages 后可一键查询并绑定 Webhook。",
    };
  }
  const res = await fetch("/api/admin/webhook", {
    headers: authHeaders(),
    cache: "no-store",
  });
  const data = await parseJsonSafe<WebhookInfoPayload>(res);
  if (!res.ok) throw new Error(data.error || "获取 Webhook 状态失败");
  return data;
}

export async function bindTelegramWebhook(): Promise<{
  ok: boolean;
  webhookUrl?: string;
  telegram?: { ok?: boolean; description?: string };
}> {
  if (isPreviewMode) {
    throw new Error("请在 Cloudflare Pages 线上环境绑定 Telegram Webhook");
  }
  const res = await fetch("/api/admin/webhook", {
    method: "POST",
    headers: authHeaders(),
  });
  const data = await parseJsonSafe<{
    ok: boolean;
    webhookUrl?: string;
    telegram?: { ok?: boolean; description?: string };
  }>(res);
  if (!res.ok) throw new Error(data.error || "绑定 Webhook 失败");
  return data;
}

async function getStaticFileIndex(): Promise<StaticFileIndex> {
  if (cachedIndex) return cachedIndex;
  const res = await fetch("/data/file-index.json", { headers: authHeaders() });
  if (!res.ok) {
    throw new Error("无法加载文件索引 /data/file-index.json");
  }
  cachedIndex = (await res.json()) as StaticFileIndex;
  return cachedIndex;
}

export async function fetchSpoofArchive(id: string): Promise<SpoofArchivePayload> {
  const apiRes = await fetch(`/api/spoof/${encodeURIComponent(id)}`, {
    headers: authHeaders(),
  });
  if (apiRes.ok) {
    return (await apiRes.json()) as SpoofArchivePayload;
  }
  if (!isPreviewMode && (apiRes.status === 401 || apiRes.status === 403)) {
    const err = await parseJsonSafe<Record<string, unknown>>(apiRes);
    throw new Error(err.error || "授权验证未通过，请重新登录");
  }

  const staticRes = await fetch(`/data/spoof/${encodeURIComponent(id)}.json`);
  if (!staticRes.ok) {
    throw new Error(`HTTP ${staticRes.status}`);
  }
  return (await staticRes.json()) as SpoofArchivePayload;
}

export async function downloadSpoofZip(
  id: string
): Promise<{ savedPath: string | null }> {
  const url = isPreviewMode
    ? `/data/spoof-zips/${encodeURIComponent(id)}.zip`
    : `/api/spoof/${encodeURIComponent(id)}?download=1`;

  const res = await fetch(url, {
    headers: isPreviewMode ? undefined : authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("授权已过期或被撤销，无法下载模块");
    }
    throw new Error(`下载失败 (HTTP ${res.status})`);
  }

  const blob = await res.blob();
  if (isApkClient()) {
    const savedPath = await saveBlobViaApk(`${id}.zip`, blob);
    return { savedPath };
  }

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = `${id}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  return { savedPath: null };
}

export async function fetchSpoofZipBase64(id: string): Promise<string> {
  const url = isPreviewMode
    ? `/data/spoof-zips/${encodeURIComponent(id)}.zip`
    : `/api/spoof/${encodeURIComponent(id)}?download=1`;

  const res = await fetch(url, {
    headers: isPreviewMode ? undefined : authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("授权已过期或被撤销，无法读取模块压缩包");
    }
    throw new Error(`获取模块失败 (HTTP ${res.status})`);
  }
  return arrayBufferToBase64(await res.arrayBuffer());
}

export async function saveTextFileDownload(
  filename: string,
  content: string
): Promise<{ savedPath: string | null }> {
  const blob = new Blob([content], { type: "text/x-shellscript" });
  if (isApkClient()) {
    const savedPath = await saveBlobViaApk(filename, blob);
    return { savedPath };
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { savedPath: null };
}

export async function fetchDirectoryEntries(
  dirPath: string
): Promise<{ currentPath: string; entries: RepoEntry[] }> {
  const apiRes = await fetch(`/api/files?dir=${encodeURIComponent(dirPath)}`, {
    headers: authHeaders(),
  });
  if (apiRes.ok) {
    return (await apiRes.json()) as {
      currentPath: string;
      entries: RepoEntry[];
    };
  }
  if (!isPreviewMode && (apiRes.status === 401 || apiRes.status === 403)) {
    const err = await parseJsonSafe<Record<string, unknown>>(apiRes);
    throw new Error(err.error || "无权访问文件目录");
  }

  const index = await getStaticFileIndex();
  const entries = index.dirs[dirPath] || [];
  return { currentPath: dirPath, entries };
}

export async function fetchSearchFiles(query: string): Promise<RepoEntry[]> {
  const apiRes = await fetch(`/api/files?search=${encodeURIComponent(query)}`, {
    headers: authHeaders(),
  });
  if (apiRes.ok) {
    const data = (await apiRes.json()) as { matches: RepoEntry[] };
    return data.matches;
  }
  if (!isPreviewMode && (apiRes.status === 401 || apiRes.status === 403)) {
    const err = await parseJsonSafe<Record<string, unknown>>(apiRes);
    throw new Error(err.error || "无权搜索文件");
  }

  const index = await getStaticFileIndex();
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return index.files.filter((f) => f.path.toLowerCase().includes(q)).slice(0, 100);
}

export async function fetchRepoFileContent(
  filePath: string
): Promise<FileDataPayload> {
  const apiRes = await fetch(`/api/files?file=${encodeURIComponent(filePath)}`, {
    headers: authHeaders(),
  });
  if (apiRes.ok) {
    return (await apiRes.json()) as FileDataPayload;
  }
  if (!isPreviewMode && (apiRes.status === 401 || apiRes.status === 403)) {
    const err = await parseJsonSafe<Record<string, unknown>>(apiRes);
    throw new Error(err.error || "无权读取文件内容");
  }

  const index = await getStaticFileIndex();
  const meta = index.files.find((f) => f.path === filePath);
  if (!meta) {
    throw new Error("File not found");
  }
  if (meta.isBinary) {
    return {
      path: meta.path,
      name: meta.name,
      size: meta.size,
      ext: meta.ext,
      isBinary: true,
      content: null,
      truncated: false,
    };
  }

  const rawRes = await fetch(`/data/raw/${meta.path}`);
  if (!rawRes.ok) {
    throw new Error(`HTTP ${rawRes.status}`);
  }
  const content = await rawRes.text();
  return {
    path: meta.path,
    name: meta.name,
    size: meta.size,
    ext: meta.ext,
    isBinary: false,
    content,
    truncated: Boolean(meta.truncated),
  };
}

export async function fetchApkReleaseStatus() {
  const res = await fetch("/api/apk", {
    headers: authHeaders(),
    cache: "no-store",
  });
  if (res.ok) {
    return await res.json();
  }
  if (!isPreviewMode && (res.status === 401 || res.status === 403)) {
    throw new Error("授权失效，无法查询 APK 发布状态");
  }
  return null;
}
