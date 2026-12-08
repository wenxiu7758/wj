"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Download,
  FileClock,
  KeyRound,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Unlink,
  UserCheck,
  UserPlus,
  XCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  authorizeUser,
  bindTelegramWebhook,
  clearUsedAuthKeysApi,
  createAuthKeyApi,
  deleteAuthKeyApi,
  fetchAdminUsers,
  fetchWebhookInfo,
  reviewPendingApplyApi,
  revokeUser,
  saveTextFileDownload,
  toggleStrictDeviceBindApi,
  unbindUserDeviceApi,
  type AdminUsersPayload,
  type WebhookInfoPayload,
} from "@/lib/client-api";

const BOT_COMMANDS = [
  { cmd: "/myid", desc: "用户发送，查看自己的 Telegram 数字 ID 与授权状态" },
  { cmd: "/apply 申请备注", desc: "未授权用户提交申请，管理员收到带审批按钮的通知" },
  { cmd: "/redeem QSON-XXXX-XXXX", desc: "用户发送，自助核销管理员签发的一次性授权码" },
  { cmd: "/allow 5123456789 30 备注", desc: "管理员授权指定 ID（支持填天数，留空则永久）" },
  { cmd: "/unbind 5123456789", desc: "管理员解绑用户已绑定的手机硬件 ID，允许换机登录" },
  { cmd: "/revoke 5123456789", desc: "管理员立即撤销该用户的 APK 与接口访问权限" },
  { cmd: "/genkey 30 VIP卡密", desc: "管理员在 Bot 内直接生成 1 个一次性授权码" },
  { cmd: "/batchkey 10 30 活动卡", desc: "管理员在 Bot 内批量生成 1~30 个授权码" },
  { cmd: "/addadmin 5123456789", desc: "添加二级 Telegram 管理员（可执行 /allow 等指令）" },
];

export default function TelegramAdminPanel() {
  const [data, setData] = useState<AdminUsersPayload | null>(null);
  const [webhook, setWebhook] = useState<WebhookInfoPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Add user form
  const [newTgId, setNewTgId] = useState("");
  const [daysPreset, setDaysPreset] = useState<string>("0");
  const [note, setNote] = useState("");
  const [notifyTg, setNotifyTg] = useState(true);
  const [submittingUser, setSubmittingUser] = useState(false);

  // Generate auth key form
  const [keyDays, setKeyDays] = useState<string>("30");
  const [keyCount, setKeyCount] = useState<string>("1");
  const [keyNote, setKeyNote] = useState("");
  const [generatingKey, setGeneratingKey] = useState(false);

  // Secondary admin form
  const [newAdminId, setNewAdminId] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bindingWebhook, setBindingWebhook] = useState(false);
  const [togglingStrict, setTogglingStrict] = useState(false);

  async function refreshAll() {
    setLoading(true);
    try {
      const [usersRes, whRes] = await Promise.all([
        fetchAdminUsers(),
        fetchWebhookInfo(),
      ]);
      setData(usersRes);
      setWebhook(whRes);
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "加载管理数据失败",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshAll();
  }, []);

  async function handleAuthorizeUser(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const clean = newTgId.trim();
    if (!/^\d{5,15}$/.test(clean)) {
      setNotice({ type: "err", text: "Telegram ID 必须为 5~15 位纯数字" });
      return;
    }
    setSubmittingUser(true);
    try {
      const daysNum = Number(daysPreset);
      await authorizeUser({
        action: "authorize_user",
        tgId: clean,
        days: daysNum > 0 ? daysNum : null,
        note: note.trim() || "控制台授权",
        notify: notifyTg,
      });
      setNewTgId("");
      setNote("");
      setNotice({ type: "ok", text: `已授权 Telegram ID ${clean}` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "授权失败",
      });
    } finally {
      setSubmittingUser(false);
    }
  }

  async function handleRevoke(tgId: string) {
    setNotice(null);
    try {
      await revokeUser(tgId);
      setNotice({ type: "ok", text: `已撤销 ${tgId} 的授权` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "撤销失败",
      });
    }
  }

  async function handleUnbind(tgId: string) {
    setNotice(null);
    try {
      await unbindUserDeviceApi(tgId);
      setNotice({ type: "ok", text: `已解绑 ${tgId} 的设备绑定，可重新在新手机登录` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "解绑失败",
      });
    }
  }

  async function handleToggleStrict(nextEnabled: boolean) {
    setNotice(null);
    setTogglingStrict(true);
    try {
      const result = await toggleStrictDeviceBindApi(nextEnabled);
      setNotice({
        type: "ok",
        text: result
          ? "已开启「一机一码」强制设备绑定"
          : "已关闭单设备限制（允许多设备使用同一 ID）",
      });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "切换失败",
      });
    } finally {
      setTogglingStrict(false);
    }
  }

  async function handleReviewApply(
    tgId: string,
    decision: "approve" | "reject",
    days?: number | null
  ) {
    setNotice(null);
    try {
      await reviewPendingApplyApi(tgId, decision, days);
      setNotice({
        type: "ok",
        text:
          decision === "approve"
            ? `已通过 ${tgId} 的授权申请（${days ? `${days}天` : "永久"}）`
            : `已拒绝 ${tgId} 的授权申请`,
      });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "审批操作失败",
      });
    }
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setGeneratingKey(true);
    try {
      const daysNum = Number(keyDays);
      const countNum = Math.min(50, Math.max(1, Number(keyCount) || 1));
      const res = await createAuthKeyApi({
        days: daysNum > 0 ? daysNum : null,
        note: keyNote.trim() || "控制台签发",
        count: countNum,
      });
      setKeyNote("");
      setNotice({
        type: "ok",
        text:
          res.keys.length > 1
            ? `已批量签发 ${res.keys.length} 个授权码（首个：${res.key.code}）`
            : `已签发一次性授权码：${res.key.code}`,
      });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "生成授权码失败",
      });
    } finally {
      setGeneratingKey(false);
    }
  }

  async function handleDeleteKey(code: string) {
    setNotice(null);
    try {
      await deleteAuthKeyApi(code);
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "删除授权码失败",
      });
    }
  }

  async function handleClearUsedKeys() {
    setNotice(null);
    try {
      const cleared = await clearUsedAuthKeysApi();
      setNotice({ type: "ok", text: `已清理 ${cleared} 个已核销授权码` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "清理失败",
      });
    }
  }

  async function handleCopyUnusedKeys() {
    const unused = (data?.keys || []).filter((k) => !k.usedBy).map((k) => k.code);
    if (!unused.length) {
      setNotice({ type: "err", text: "当前没有未使用的授权码" });
      return;
    }
    try {
      await navigator.clipboard.writeText(unused.join("\n"));
      setNotice({ type: "ok", text: `已复制 ${unused.length} 个未使用授权码到剪贴板` });
    } catch {
      setNotice({ type: "err", text: "复制失败，请使用导出 TXT" });
    }
  }

  async function handleExportUnusedKeys() {
    const unused = (data?.keys || []).filter((k) => !k.usedBy);
    if (!unused.length) {
      setNotice({ type: "err", text: "当前没有未使用的授权码可导出" });
      return;
    }
    const content = unused
      .map((k) => `${k.code}\t${k.days ? `${k.days}天` : "永久"}\t${k.note}`)
      .join("\n");
    try {
      const { savedPath } = await saveTextFileDownload(
        `qson-keys-${new Date().toISOString().slice(0, 10)}.txt`,
        content
      );
      setNotice({
        type: "ok",
        text: savedPath
          ? `已导出 ${unused.length} 个授权码至 ${savedPath}`
          : `已导出 ${unused.length} 个未使用授权码`,
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "导出失败",
      });
    }
  }

  async function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const clean = newAdminId.trim();
    if (!/^\d{5,15}$/.test(clean)) {
      setNotice({ type: "err", text: "管理员 ID 必须为 5~15 位纯数字" });
      return;
    }
    try {
      await authorizeUser({ action: "add_admin", tgId: clean });
      setNewAdminId("");
      setNotice({ type: "ok", text: `已添加二级 Telegram 管理员 ${clean}` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "添加管理员失败",
      });
    }
  }

  async function handleRemoveAdmin(tgId: string) {
    setNotice(null);
    try {
      await authorizeUser({ action: "remove_admin", tgId });
      setNotice({ type: "ok", text: `已移除二级管理员 ${tgId}` });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "移除失败",
      });
    }
  }

  async function handleBindWebhook() {
    setNotice(null);
    setBindingWebhook(true);
    try {
      const res = await bindTelegramWebhook();
      setNotice({
        type: res.ok ? "ok" : "err",
        text: res.ok
          ? `Webhook 已成功绑定至 ${res.webhookUrl}`
          : res.telegram?.description || "绑定失败",
      });
      await refreshAll();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "绑定 Webhook 失败",
      });
    } finally {
      setBindingWebhook(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(text);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
            notice.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-100"
          >
            关闭
          </button>
        </div>
      )}

      {/* Top Grid: Bot Webhook & Add User */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Bot className="h-5 w-5 text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Telegram Bot 与 Webhook 状态
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                刷新
              </button>
              <button
                type="button"
                onClick={() => void handleBindWebhook()}
                disabled={bindingWebhook || !data?.tgBotConfigured}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Link2 className="h-3.5 w-3.5" />
                {bindingWebhook ? "绑定中..." : "一键绑定 Webhook"}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#0B1120] p-3">
                <div className="text-slate-400">Bot Token 环境变量</div>
                <div
                  className={`mt-1 font-medium ${
                    data?.tgBotConfigured ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  {data?.tgBotConfigured ? "已配置 TG_BOT_TOKEN" : "未配置 TG_BOT_TOKEN"}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B1120] p-3">
                <div className="text-slate-400">持久化存储 (QSON_KV)</div>
                <div
                  className={`mt-1 font-medium ${
                    data?.kvBound ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  {data?.kvBound ? "已绑定 Cloudflare KV" : "未绑定 KV（仅内存有效）"}
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-[#0B1120] p-3">
              <div className="text-slate-400">Webhook 接收地址</div>
              <div className="mt-1 break-all font-mono text-[11px] text-slate-200">
                {webhook?.info?.result?.url ||
                  webhook?.message ||
                  "https://8833.cc.cd/api/tg/webhook（等待绑定）"}
              </div>
              {webhook?.info?.result?.last_error_message && (
                <div className="mt-1.5 text-[11px] text-rose-300">
                  最近回调报错：{webhook.info.result.last_error_message}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#0B1120] p-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-blue-400" />
                <div>
                  <div className="font-medium text-slate-200">
                    一机一码强制绑定（Strict Device Bind）
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {data?.strictDeviceBind !== false
                      ? "已开启：每个授权 ID 仅限在首次登录的 APK 手机使用"
                      : "已关闭：允许同一授权 ID 在多台设备登录"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={togglingStrict}
                onClick={() =>
                  void handleToggleStrict(!(data?.strictDeviceBind !== false))
                }
                className={`shrink-0 rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition disabled:opacity-50 ${
                  data?.strictDeviceBind !== false
                    ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30"
                    : "border border-slate-700 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {data?.strictDeviceBind !== false ? "已开启 · 点击关闭" : "已关闭 · 点击开启"}
              </button>
            </div>
          </div>
        </section>

        {/* Authorize User ID Form */}
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
            <UserPlus className="h-5 w-5 text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              直接授权 Telegram 用户 ID
            </h2>
          </div>

          <form onSubmit={handleAuthorizeUser} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400">
                  用户 Telegram ID（纯数字）
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={newTgId}
                  onChange={(e) => setNewTgId(e.target.value)}
                  placeholder="例如：5123456789"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">有效期限</label>
                <select
                  value={daysPreset}
                  onChange={(e) => setDaysPreset(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
                >
                  <option value="0">永久有效</option>
                  <option value="7">7 天体验</option>
                  <option value="30">30 天月卡</option>
                  <option value="90">90 天季卡</option>
                  <option value="365">365 天年卡</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
              <div>
                <label className="block text-xs text-slate-400">备注信息</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="可选，如：设备用户 / 群友"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={submittingUser}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-blue-500 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {submittingUser ? "写入中..." : "添加授权 ID"}
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={notifyTg}
                onChange={(e) => setNotifyTg(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-600 bg-[#0B1120] accent-blue-600"
              />
              <span>若已配置 Bot Token，同时向该用户私信发送授权通知</span>
            </label>
          </form>
        </section>
      </div>

      {/* Pending Apply Requests */}
      {data?.pendingRequests && data.pendingRequests.length > 0 && (
        <section className="rounded-xl border border-amber-500/30 bg-[#0F172A]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                待审核 /apply 申请 ({data.pendingRequests.length})
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              也可在 Telegram 私聊中直接点击审批按钮
            </span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {data.pendingRequests.map((req) => (
              <div
                key={req.tgId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-100">
                      {req.tgId}
                    </span>
                    {req.username && (
                      <span className="font-mono text-blue-300">@{req.username}</span>
                    )}
                    {req.firstName && (
                      <span className="text-slate-300">{req.firstName}</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    留言：{req.note || "无"} · 申请于{" "}
                    {new Date(req.requestedAt).toLocaleString("zh-CN")}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleReviewApply(req.tgId, "approve", 30)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 font-medium text-white whitespace-nowrap hover:bg-blue-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    30天通过
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewApply(req.tgId, "approve", null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-medium text-white whitespace-nowrap hover:bg-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    永久通过
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewApply(req.tgId, "reject")}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-rose-300 whitespace-nowrap hover:bg-rose-500/15"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    拒绝
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Authorized Users Table */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              已授权用户白名单 ({(data?.users.length || 0) + (data?.envAllowedUsers.length || 0)})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              撤销授权或解绑设备后，对应用户的旧设备会话将在下次校验时立即失效。
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            环境变量固定白名单：{data?.envAllowedUsers.length || 0} 个
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0B1120]/60 text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Telegram ID</th>
                <th className="px-5 py-3 font-medium">备注</th>
                <th className="px-5 py-3 font-medium">绑定 APK 设备</th>
                <th className="px-5 py-3 font-medium">到期时间</th>
                <th className="px-5 py-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {data?.envAllowedUsers.map((id) => (
                <tr key={`env-${id}`} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3 font-mono font-medium text-slate-100 tabular-nums">
                    {id}
                  </td>
                  <td className="px-5 py-3 text-slate-300">环境变量 ALLOWED_TG_IDS</td>
                  <td className="px-5 py-3 font-mono text-slate-500">—</td>
                  <td className="px-5 py-3 text-emerald-400">永久（环境变量）</td>
                  <td className="px-5 py-3 text-right text-slate-500">只读</td>
                </tr>
              ))}
              {data?.users.length === 0 && (!data?.envAllowedUsers || data.envAllowedUsers.length === 0) ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    暂无已授权用户，请在上方添加 Telegram ID 或生成一次性授权码。
                  </td>
                </tr>
              ) : (
                data?.users.map((u) => {
                  const expired =
                    u.expiresAt && new Date(u.expiresAt).getTime() < Date.now();
                  return (
                    <tr key={u.tgId} className="hover:bg-slate-800/30">
                      <td className="px-5 py-3 font-mono font-medium text-slate-100 tabular-nums">
                        {u.tgId}
                      </td>
                      <td className="px-5 py-3 text-slate-300">{u.note}</td>
                      <td className="px-5 py-3 font-mono text-slate-400">
                        {u.boundDeviceId || "未绑定设备"}
                      </td>
                      <td
                        className={`px-5 py-3 tabular-nums ${
                          expired
                            ? "text-rose-400"
                            : u.expiresAt
                              ? "text-slate-200"
                              : "text-emerald-400"
                        }`}
                      >
                        {u.expiresAt
                          ? `${new Date(u.expiresAt).toLocaleDateString("zh-CN")}${expired ? " (已过期)" : ""}`
                          : "永久有效"}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {u.boundDeviceId && (
                            <button
                              type="button"
                              onClick={() => void handleUnbind(u.tgId)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-amber-300 transition hover:bg-amber-500/15 hover:text-amber-200"
                            >
                              <Unlink className="h-3.5 w-3.5" />
                              解绑
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleRevoke(u.tgId)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-rose-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            撤销
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Grid: Auth Keys & Telegram Admins & Commands */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                一次性授权码签发 ({data?.keys.length || 0})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => void handleCopyUnusedKeys()}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:bg-slate-800"
              >
                <Copy className="h-3 w-3" />
                复制可用
              </button>
              <button
                type="button"
                onClick={() => void handleExportUnusedKeys()}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:bg-slate-800"
              >
                <Download className="h-3 w-3" />
                导出 TXT
              </button>
              <button
                type="button"
                onClick={() => void handleClearUsedKeys()}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <Trash2 className="h-3 w-3" />
                清理已用
              </button>
            </div>
          </div>

          <form onSubmit={handleCreateKey} className="mt-4 flex flex-wrap gap-2">
            <select
              value={keyDays}
              onChange={(e) => setKeyDays(e.target.value)}
              aria-label="授权码天数"
              className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="7">7 天</option>
              <option value="30">30 天</option>
              <option value="90">90 天</option>
              <option value="0">永久</option>
            </select>
            <select
              value={keyCount}
              onChange={(e) => setKeyCount(e.target.value)}
              aria-label="批量生成数量"
              className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="1">1 张</option>
              <option value="5">5 张</option>
              <option value="10">10 张</option>
              <option value="20">20 张</option>
              <option value="50">50 张</option>
            </select>
            <input
              type="text"
              value={keyNote}
              onChange={(e) => setKeyNote(e.target.value)}
              placeholder="备注（可选）"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={generatingKey}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {Number(keyCount) > 1 ? `批量生成 ${keyCount} 张` : "生成授权码"}
            </button>
          </form>

          <div className="mt-4 max-h-64 divide-y divide-slate-800/80 overflow-y-auto border-t border-slate-800">
            {data?.keys.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                暂无授权码记录
              </div>
            ) : (
              data?.keys.map((k) => (
                <div
                  key={k.code}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-100">
                        {k.code}
                      </span>
                      <span className="text-slate-400">
                        {k.days ? `${k.days}天` : "永久"} · {k.note}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {k.usedBy ? `已由 ${k.usedBy} 激活` : "未使用"}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyText(k.code)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-slate-300 hover:bg-slate-800"
                    >
                      {copiedKey === k.code ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteKey(k.code)}
                      aria-label={`删除 ${k.code}`}
                      className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <div className="space-y-6">
          {/* Telegram Admins */}
          <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
              <Shield className="h-5 w-5 text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Telegram 管理员名单
              </h2>
            </div>

            <form onSubmit={handleAddAdmin} className="mt-4 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={newAdminId}
                onChange={(e) => setNewAdminId(e.target.value)}
                placeholder="输入要委任为二级管理员的 TG ID"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 whitespace-nowrap hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                添加管理员
              </button>
            </form>

            <div className="mt-3 divide-y divide-slate-800/80 text-xs">
              {data?.envAdmins.map((id) => (
                <div key={`ea-${id}`} className="flex items-center justify-between py-2">
                  <span className="font-mono text-slate-100">{id}</span>
                  <span className="text-slate-400">主管理员 (TG_ADMIN_IDS)</span>
                </div>
              ))}
              {data?.extraAdmins.map((id) => (
                <div key={`xa-${id}`} className="flex items-center justify-between py-2">
                  <span className="font-mono text-slate-100">{id} · 二级管理员</span>
                  <button
                    type="button"
                    onClick={() => void handleRemoveAdmin(id)}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    移除
                  </button>
                </div>
              ))}
              {(!data?.envAdmins.length && !data?.extraAdmins.length) && (
                <div className="py-3 text-slate-400">
                  暂无 Telegram 管理员。建议在 Cloudflare 环境变量设置 <code className="font-mono text-slate-200">TG_ADMIN_IDS</code>，或在此添加您的 TG ID。
                </div>
              )}
            </div>
          </section>

          {/* Bot Commands Cheat Sheet */}
          <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Bot 常用管理指令速查
            </h3>
            <div className="mt-3 divide-y divide-slate-800/80">
              {BOT_COMMANDS.map((item) => (
                <div
                  key={item.cmd}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <code className="font-mono text-blue-300">{item.cmd}</code>
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(item.cmd)}
                    className="shrink-0 rounded px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                    title="复制指令"
                  >
                    {copiedKey === item.cmd ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Audit Logs */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <FileClock className="h-4 w-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-slate-100">
            最近安全审计日志 ({data?.auditLogs?.length || 0})
          </h3>
        </div>
        <div className="mt-3 max-h-56 divide-y divide-slate-800/70 overflow-y-auto text-xs">
          {!data?.auditLogs?.length ? (
            <div className="py-5 text-center text-slate-400">暂无审计记录</div>
          ) : (
            data.auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <span className="font-mono text-blue-300">[{log.action}]</span>{" "}
                  <span className="text-slate-200">{log.detail}</span>{" "}
                  <span className="font-mono text-[11px] text-slate-500">
                    by {log.actor}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                  {new Date(log.at).toLocaleString("zh-CN")}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
