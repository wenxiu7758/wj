"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Gamepad2,
  Play,
  Power,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Zap,
} from "lucide-react";
import type { CleanScriptInfo } from "@/lib/apk-reader";
import {
  checkApkRoot,
  isApkClient,
  launchApkPackage,
  rebootApkDevice,
  runApkRootScript,
} from "@/lib/apk-bridge";
import { saveTextFileDownload } from "@/lib/client-api";

function generateLuhnImei(): string {
  const digits: number[] = [];
  for (let i = 0; i < 14; i++) {
    digits.push(Math.floor(Math.random() * 10));
  }
  let sum = 0;
  for (let i = 13; i >= 0; i--) {
    let d = digits[i];
    if ((14 - i) % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  const check = (10 - (sum % 10)) % 10;
  return digits.join("") + String(check);
}

function randomHex(len: number): string {
  const chars = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateLocalMac(): string {
  const firstByte = (Math.floor(Math.random() * 256) & 0xfc) | 0x02;
  const bytes = [firstByte.toString(16).padStart(2, "0")];
  for (let i = 0; i < 5; i++) {
    bytes.push(Math.floor(Math.random() * 256).toString(16).padStart(2, "0"));
  }
  return bytes.join(":");
}

export default function CleanScriptsPanel({
  scripts,
}: {
  scripts: CleanScriptInfo[];
}) {
  const [selectedId, setSelectedId] = useState<string>(scripts[0]?.id || "");
  const [viewMode, setViewMode] = useState<"source" | "terminal">("source");
  const [simLogs, setSimLogs] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // APK Native Root state
  const [inApk, setInApk] = useState(false);
  const [hasRoot, setHasRoot] = useState(false);
  const [disableAutoReboot, setDisableAutoReboot] = useState(true);
  const [lastExitCode, setLastExitCode] = useState<number | null>(null);

  useEffect(() => {
    const apk = isApkClient();
    setInApk(apk);
    if (apk) {
      setHasRoot(checkApkRoot());
      setViewMode("terminal");
    }
  }, []);

  const selected =
    scripts.find((s) => s.id === selectedId) || scripts[0] || null;

  async function runDrySimulation() {
    if (!selected || running) return;
    setRunning(true);
    setLastExitCode(null);
    setViewMode("terminal");
    const imei = generateLuhnImei();
    const mac = generateLocalMac();
    const androidId = randomHex(16);
    const serial = Math.floor(1e11 + Math.random() * 9e11).toString();
    const drmid = randomHex(64);

    const lines = [
      `[演练] ${selected.gameName} (${selected.version}) · ${selected.packageName}`,
      `[OK] 检查目标进程状态：允许继续`,
      `[1/6] 停止游戏进程 (am force-stop ${selected.packageName})`,
      `[2/6] 清理缓存与残留标识 (/data/user/0, Android/data, UE4/Unity Saved)`,
      `[3/6] 生成随机设备识别码样本（不改动本机系统）：`,
      `      IMEI:       ${imei}`,
      `      Serial:     ${serial}`,
      `      MAC:        ${mac}`,
      `      Android_ID: ${androidId}`,
      `      Config:     ${selected.identDir || "/data/adb/qson_dfm"}/identity.conf`,
      `[4/6] 随机生成 DRMID 样本 -> ${drmid.slice(0, 24)}...`,
      `[5/6] 系统参数校验 (${selected.logfile})`,
      `[6/6] 模拟演示完成 — 在已 Root 的 APK 中可直接点击「Root 实机执行」`,
    ];

    setSimLogs([]);
    for (const line of lines) {
      await new Promise((r) => setTimeout(r, 70));
      setSimLogs((prev) => [...prev, line]);
    }
    setRunning(false);
  }

  async function runOnDeviceRoot() {
    if (!selected || running) return;
    setRunning(true);
    setLastExitCode(null);
    setNotice(null);
    setViewMode("terminal");

    let scriptBody = selected.content;
    if (disableAutoReboot) {
      scriptBody = scriptBody.replace(/^AUTO_REBOOT=1/m, "AUTO_REBOOT=0");
    }

    setSimLogs([
      `[Root] 正在通过 su 执行 ${selected.filename} (${selected.gameName})...`,
      disableAutoReboot
        ? "[提示] 已设置 AUTO_REBOOT=0，执行完成后请手动确认重启"
        : "[提示] 脚本启用了 AUTO_REBOOT=1，完成后将自动重启手机",
    ]);

    try {
      const exitCode = await runApkRootScript(scriptBody, (line) => {
        setSimLogs((prev) => [...prev, line]);
      });
      setLastExitCode(exitCode);
      setHasRoot(true);
      setSimLogs((prev) => [...prev, `[完成] 脚本退出码：${exitCode}`]);
    } catch (err) {
      setSimLogs((prev) => [
        ...prev,
        `[错误] ${err instanceof Error ? err.message : "Root 执行失败"}`,
      ]);
      setLastExitCode(-1);
    } finally {
      setRunning(false);
    }
  }

  async function copyScript() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  async function downloadScriptFile() {
    if (!selected) return;
    setNotice(null);
    try {
      const { savedPath } = await saveTextFileDownload(
        selected.filename,
        selected.content
      );
      if (savedPath) {
        setNotice({ type: "ok", text: `脚本已保存至手机：${savedPath}` });
      }
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "保存脚本失败",
      });
    }
  }

  if (!selected) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-6 text-sm text-slate-400">
        未找到清理脚本资产。
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
            notice.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {notice.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span className="truncate font-mono">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 text-slate-400 hover:text-slate-100"
          >
            关闭
          </button>
        </div>
      )}

      {/* 4 Game Selectors */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {scripts.map((script) => {
          const active = script.id === selected.id;
          return (
            <button
              key={script.id}
              type="button"
              onClick={() => {
                setSelectedId(script.id);
                setSimLogs([]);
                setLastExitCode(null);
              }}
              className={`rounded-xl border p-4 text-left transition ${
                active
                  ? "border-blue-500 bg-[#131B2E]"
                  : "border-slate-800 bg-[#0F172A] hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-medium text-blue-400">
                  {script.filename}
                </span>
                <span className="font-mono text-slate-400">{script.version}</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-100">
                {script.gameName}
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-slate-400">
                {script.packageName}
              </div>
              <div className="mt-2 font-mono text-[11px] text-slate-500 tabular-nums">
                {script.lineCount} 行 · {(script.sizeBytes / 1024).toFixed(1)} KB
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Script Workbench */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A]">
        <div className="flex flex-col gap-3 border-b border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              {selected.gameName} · {selected.filename}
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-400">
              目标包名：{selected.packageName} · 日志：{selected.logfile}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("terminal")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                viewMode === "terminal"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              {inApk ? "Root 终端" : "模拟演练"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("source")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                viewMode === "source"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              脚本源码
            </button>
            <button
              type="button"
              onClick={copyScript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 whitespace-nowrap hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  复制脚本
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void downloadScriptFile()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500"
            >
              <Download className="h-3.5 w-3.5" />
              {inApk ? "保存 .sh 到手机" : "下载 .sh"}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2 border-b border-slate-800 bg-[#0B1120]/70 px-5 py-2.5 text-xs text-amber-300/90">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            {inApk
              ? hasRoot
                ? "已检测到设备 Root (su) 权限，可直接在下方运行清理脚本并查看实时输出。"
                : "当前运行在 APK 内，点击「Root 实机执行」时请在 Magisk / KernelSU 弹窗中授予 su 权限。"
              : "浏览器端无 Android 系统权限，仅支持源码查看、下载及安全模拟演练；安装 APK 后可在手机内直接 Root 执行。"}
          </span>
        </div>

        {viewMode === "source" ? (
          <pre className="max-h-[540px] overflow-auto bg-[#0B1120] p-5 font-mono text-xs leading-relaxed text-slate-200">
            {selected.content}
          </pre>
        ) : (
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs text-slate-300">
                {selected.highlights.map((h, i) => (
                  <div key={i}>• {h}</div>
                ))}
                {inApk && (
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-slate-400">
                    <input
                      type="checkbox"
                      checked={disableAutoReboot}
                      onChange={(e) => setDisableAutoReboot(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-600 bg-[#0B1120] accent-blue-600"
                    />
                    <span>执行后暂不自动重启（建议开启，方便先查看清理日志）</span>
                  </label>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {inApk && (
                  <button
                    type="button"
                    onClick={() => void runOnDeviceRoot()}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    {running ? "执行中..." : "Root 实机执行"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={runDrySimulation}
                  disabled={running}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 ${
                    inApk
                      ? "border border-slate-700 text-slate-200 hover:bg-slate-800"
                      : "bg-blue-600 text-white hover:bg-blue-500"
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                  {running && !inApk ? "模拟中..." : "安全模拟演练"}
                </button>
                {inApk && (
                  <button
                    type="button"
                    onClick={() => {
                      const ok = launchApkPackage(selected.packageName);
                      if (!ok) {
                        setNotice({
                          type: "err",
                          text: `未在手机上检测到 ${selected.gameName} (${selected.packageName})，或无法启动主界面`,
                        });
                      } else {
                        setNotice({
                          type: "ok",
                          text: `正在拉起 ${selected.gameName}...`,
                        });
                      }
                    }}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-2 text-xs font-medium text-blue-300 whitespace-nowrap hover:bg-blue-600/25 disabled:opacity-50"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    启动游戏
                  </button>
                )}
                {inApk && lastExitCode === 0 && (
                  <button
                    type="button"
                    onClick={() => rebootApkDevice()}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-amber-500"
                  >
                    <Power className="h-3.5 w-3.5" />
                    立即重启设备
                  </button>
                )}
                {simLogs.length > 0 && !running && (
                  <button
                    type="button"
                    onClick={() => {
                      setSimLogs([]);
                      setLastExitCode(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    清空
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-[280px] max-h-[440px] overflow-auto rounded-lg border border-slate-800 bg-[#0B1120] p-4 font-mono text-xs leading-relaxed text-slate-200">
              {simLogs.length === 0 ? (
                <div className="text-slate-500">
                  {inApk
                    ? `$ 点击「Root 实机执行」运行 ${selected.filename}，或先点击「安全模拟演练」预览流程...`
                    : `$ 点击「安全模拟演练」预览 ${selected.filename} 的 6 阶段执行流程...`}
                </div>
              ) : (
                simLogs.map((line, idx) => (
                  <div
                    key={idx}
                    className={
                      line.startsWith("[OK]") || line.startsWith("[完成]")
                        ? "text-emerald-400"
                        : line.startsWith("[错误]")
                          ? "text-rose-400"
                          : line.startsWith("[演练]") || line.startsWith("[Root]")
                            ? "font-semibold text-blue-400"
                            : "text-slate-200"
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
