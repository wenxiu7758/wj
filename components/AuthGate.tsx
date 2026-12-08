"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowRight,
  KeyRound,
  Lock,
  Send,
  ShieldCheck,
  Smartphone,
  UserCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  getSavedApkTgId,
  saveApkTgId,
} from "@/lib/apk-bridge";
import {
  sendTelegramOtp,
  setupAdminPassword,
  verifyLogin,
  type AuthStatusPayload,
  type SessionInfo,
} from "@/lib/client-api";

export default function AuthGate({
  appName,
  versionName,
  authStatus,
  isAndroidApk,
  deviceId,
  onAuthenticated,
}: {
  appName: string;
  versionName: string;
  authStatus: AuthStatusPayload;
  isAndroidApk: boolean;
  deviceId: string | null;
  onAuthenticated: (session: SessionInfo, refreshedStatus?: AuthStatusPayload) => void;
}) {
  const [tab, setTab] = useState<"telegram" | "admin">("telegram");
  const [verifyMethod, setVerifyMethod] = useState<"otp" | "key">(
    authStatus.tgBotConfigured ? "otp" : "key"
  );

  // Telegram user state
  const [tgId, setTgId] = useState(() =>
    isAndroidApk ? getSavedApkTgId() : ""
  );
  const [otp, setOtp] = useState("");
  const [authKey, setAuthKey] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  // Admin state
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSendOtp() {
    setErrorMsg(null);
    setOtpNotice(null);
    const clean = tgId.trim();
    if (!/^\d{5,15}$/.test(clean)) {
      setErrorMsg("请先输入 5~15 位纯数字 Telegram ID");
      return;
    }
    setSendingOtp(true);
    try {
      const msg = await sendTelegramOtp(clean);
      setOtpNotice(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "发送验证码失败");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSubmitUser(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const session = await verifyLogin({
        mode: "telegram",
        tgId: tgId.trim(),
        otp: verifyMethod === "otp" ? otp.trim() : undefined,
        code: verifyMethod === "key" ? authKey.trim() : undefined,
        deviceId: deviceId || undefined,
      });
      if (isAndroidApk) {
        saveApkTgId(tgId.trim());
      }
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "登录验证失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (!authStatus.adminConfigured) {
        if (adminPassword.trim().length < 6) {
          throw new Error("管理员密码长度至少为 6 位");
        }
        if (adminPassword !== confirmPassword) {
          throw new Error("两次输入的密码不一致");
        }
        const session = await setupAdminPassword(adminPassword);
        onAuthenticated(session, { ...authStatus, adminConfigured: true });
      } else {
        const session = await verifyLogin({
          mode: "admin",
          password: adminPassword,
        });
        onAuthenticated(session);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "管理员验证失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0B1120] px-4 py-10 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="mx-auto w-full max-w-5xl"
      >
        {authStatus.previewMode && (
          <div className="mb-6 flex items-center gap-2.5 border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 rounded-lg">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              当前处于本地开发预览模式，授权记录仅保存在当前页面内存中；部署到 Cloudflare Pages 后将由真实后端、KV 存储与 Telegram Bot 强制鉴权。
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] lg:grid-cols-12">
          {/* Left Guide Panel */}
          <div className="flex flex-col justify-between border-b border-slate-800 p-7 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <div className="flex items-center gap-3.5">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-[#0B1120]">
                  <Image
                    src="/images/ic_launcher.png"
                    alt={appName}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-tight text-slate-100">
                    {appName}
                  </h1>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    v{versionName} · {authStatus.backendUrl.replace(/^https?:\/\//, "")}
                  </p>
                </div>
              </div>

              <p className="mt-6 text-sm leading-relaxed text-slate-300">
                为防止资源未授权分发，本工具与 Android APK 已启用 Telegram Bot 实名 ID 鉴权。仅获管理员授权或持有卡密的账号可解锁机型伪装库与清理脚本。
              </p>

              <div className="mt-7 space-y-4 border-t border-slate-800/80 pt-6">
                <div className="text-xs font-semibold tracking-wide text-slate-400">
                  使用流程（3 步完成授权）
                </div>
                <ol className="space-y-3.5 text-xs leading-relaxed text-slate-300">
                  <li className="flex gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-[11px] font-semibold text-blue-400 tabular-nums">
                      1
                    </span>
                    <div>
                      <span className="font-medium text-slate-100">获取 Telegram ID</span>
                      <p className="mt-0.5 text-slate-400">
                        向绑定的 Telegram Bot 发送 <code className="font-mono text-slate-200">/myid</code> 获取数字 ID。
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-[11px] font-semibold text-blue-400 tabular-nums">
                      2
                    </span>
                    <div>
                      <span className="font-medium text-slate-100">管理员审核或领取卡密</span>
                      <p className="mt-0.5 text-slate-400">
                        由管理员在 Bot 发送 <code className="font-mono text-slate-200">/allow 您的ID</code>，或签发一次性授权码 <code className="font-mono text-slate-200">QSON-XXXX-XXXX</code>。
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-[11px] font-semibold text-blue-400 tabular-nums">
                      3
                    </span>
                    <div>
                      <span className="font-medium text-slate-100">在右侧验证进入控制台</span>
                      <p className="mt-0.5 text-slate-400">
                        支持 Bot 私信 6 位验证码或授权码直接激活；Android APK 会自动绑定设备硬件标识。
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
              {isAndroidApk ? (
                <div className="flex items-center gap-2 text-emerald-400">
                  <Smartphone className="h-4 w-4 shrink-0" />
                  <span className="truncate font-mono tabular-nums">
                    APK 客户端已连接 · 设备 {deviceId || "unknown"}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span>
                    Bot 状态：{authStatus.tgBotConfigured ? "已连接" : "未配置 Token"}
                  </span>
                  <span>
                    KV 存储：{authStatus.kvBound ? "已持久化" : "内存模式"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="p-7 lg:col-span-7">
            <div className="flex border-b border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTab("telegram");
                  setErrorMsg(null);
                }}
                className={`flex items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium whitespace-nowrap shrink-0 transition ${
                  tab === "telegram"
                    ? "border-blue-500 text-slate-100"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <UserCheck className="h-4 w-4" />
                用户授权进入
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("admin");
                  setErrorMsg(null);
                }}
                className={`flex items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium whitespace-nowrap shrink-0 transition ${
                  tab === "admin"
                    ? "border-blue-500 text-slate-100"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                管理员登录
              </button>
            </div>

            {errorMsg && (
              <div className="mt-5 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {otpNotice && (
              <div className="mt-5 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{otpNotice}</span>
              </div>
            )}

            {tab === "telegram" ? (
              <form onSubmit={handleSubmitUser} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="tg-id-input"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Telegram 数字 ID
                  </label>
                  <input
                    id="tg-id-input"
                    type="text"
                    inputMode="numeric"
                    value={tgId}
                    onChange={(e) => setTgId(e.target.value)}
                    placeholder="例如：5123456789（向 Bot 发送 /myid 获取）"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      验证方式
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-800 bg-[#0B1120] p-0.5">
                      <button
                        type="button"
                        onClick={() => setVerifyMethod("otp")}
                        className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
                          verifyMethod === "otp"
                            ? "bg-slate-800 text-slate-100"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Bot 验证码
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerifyMethod("key")}
                        className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
                          verifyMethod === "key"
                            ? "bg-slate-800 text-slate-100"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        一次性授权码
                      </button>
                    </div>
                  </div>

                  {verifyMethod === "otp" ? (
                    <div className="mt-3 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          placeholder={
                            authStatus.tgBotConfigured
                              ? "输入 6 位 Bot 验证码"
                              : "当前未配置 Bot Token，已授权 ID 可留空或改用授权码"
                          }
                          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0B1120] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={sendingOtp || !authStatus.tgBotConfigured}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-100 whitespace-nowrap transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {sendingOtp ? "发送中..." : "发送验证码"}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        点击「发送验证码」前，请确认您已在 Telegram 中向 Bot 发送过 <code className="font-mono text-slate-300">/start</code>。
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          value={authKey}
                          onChange={(e) => setAuthKey(e.target.value.toUpperCase())}
                          placeholder="QSON-XXXX-XXXX"
                          className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2.5 pl-10 pr-3.5 font-mono text-sm uppercase text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        一次性授权码激活后将自动把您的 Telegram ID 加入永久或指定天数白名单。
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                  <span>{submitting ? "正在校验权限..." : "验证并进入工作台"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmitAdmin} className="mt-6 space-y-5">
                {!authStatus.adminConfigured ? (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-blue-500/25 bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-200">
                      首次使用检测到尚未设置管理员密码，请立即创建主管理员密码（至少 6 位）。也可在 Cloudflare 环境变量中配置 <code className="font-mono">ADMIN_PASSWORD</code>。
                    </div>
                    <div>
                      <label
                        htmlFor="setup-admin-pw"
                        className="block text-xs font-medium text-slate-300"
                      >
                        设置管理员密码
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          id="setup-admin-pw"
                          type="password"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="至少 6 位字符"
                          className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="confirm-admin-pw"
                        className="block text-xs font-medium text-slate-300"
                      >
                        确认管理员密码
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          id="confirm-admin-pw"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="再次输入密码"
                          className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="login-admin-pw"
                      className="block text-xs font-medium text-slate-300"
                    >
                      管理员密码
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        id="login-admin-pw"
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="输入后台管理密码"
                        className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      若您已被列入 <code className="font-mono text-slate-300">TG_ADMIN_IDS</code>，也可直接切回「用户授权进入」使用个人 TG ID 与 Bot 验证码登录管理后台。
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                  <span>
                    {submitting
                      ? "处理中..."
                      : !authStatus.adminConfigured
                        ? "创建密码并进入后台"
                        : "登录管理员控制台"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
