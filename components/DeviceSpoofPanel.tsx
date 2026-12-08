"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  Loader2,
  Power,
  Search,
  Smartphone,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import type { SpoofCatalogItem } from "@/lib/apk-reader";
import {
  checkApkRoot,
  isApkClient,
  rebootApkDevice,
  runApkFlashModule,
} from "@/lib/apk-bridge";
import {
  downloadSpoofZip,
  fetchSpoofArchive,
  fetchSpoofZipBase64,
  type SpoofArchivePayload,
} from "@/lib/client-api";

export default function DeviceSpoofPanel({
  items,
}: {
  items: SpoofCatalogItem[];
}) {
  const [query, setQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [osFilter, setOsFilter] = useState("ALL");
  const [selectedItem, setSelectedItem] = useState<SpoofCatalogItem | null>(null);
  const [archive, setArchive] = useState<SpoofArchivePayload | null>(null);
  const [loadingArchive, setLoadingArchive] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [activeFile, setActiveFile] = useState<string>("system.prop");
  const [copied, setCopied] = useState(false);

  // APK Native Root flash state
  const [inApk, setInApk] = useState(false);
  const [hasRoot, setHasRoot] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [flashLogs, setFlashLogs] = useState<string[]>([]);
  const [flashExitCode, setFlashExitCode] = useState<number | null>(null);

  useEffect(() => {
    const apk = isApkClient();
    setInApk(apk);
    if (apk) {
      setHasRoot(checkApkRoot());
    }
  }, []);

  const brands = useMemo(
    () => Array.from(new Set(items.map((i) => i.brand))).sort(),
    [items]
  );
  const osList = useMemo(
    () => Array.from(new Set(items.map((i) => i.os))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (brandFilter !== "ALL" && item.brand !== brandFilter) return false;
      if (osFilter !== "ALL" && item.os !== osFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.chip.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
      );
    });
  }, [items, query, brandFilter, osFilter]);

  async function openModule(item: SpoofCatalogItem) {
    setSelectedItem(item);
    setLoadingArchive(true);
    setArchiveError(null);
    setArchive(null);
    setFlashLogs([]);
    setFlashExitCode(null);
    try {
      const data = await fetchSpoofArchive(item.id);
      setArchive(data);
      const defaultEntry =
        data.entries.find((e) => e.name === "system.prop") || data.entries[0];
      setActiveFile(defaultEntry?.name || "");
    } catch (err) {
      setArchiveError(
        err instanceof Error ? err.message : "无法读取模块压缩包"
      );
    } finally {
      setLoadingArchive(false);
    }
  }

  async function handleDownload(id: string) {
    setNotice(null);
    setDownloadingId(id);
    try {
      const { savedPath } = await downloadSpoofZip(id);
      if (savedPath) {
        setNotice({ type: "ok", text: `已保存模块至手机：${savedPath}` });
      }
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "下载模块失败",
      });
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleFlashModule(item: SpoofCatalogItem) {
    if (flashing) return;
    setFlashLogs([`[准备] 正在拉取 ${item.id}.zip (${item.model}) ...`]);
    setFlashExitCode(null);
    setFlashing(true);
    try {
      const b64 = await fetchSpoofZipBase64(item.id);
      setFlashLogs((prev) => [
        ...prev,
        "[Root] 正在调用 Magisk / KernelSU / APatch 刷入模块...",
      ]);
      const code = await runApkFlashModule(item.id, b64, (line) => {
        setFlashLogs((prev) => [...prev, line]);
      });
      setFlashExitCode(code);
      setHasRoot(true);
    } catch (err) {
      setFlashLogs((prev) => [
        ...prev,
        `[错误] ${err instanceof Error ? err.message : "刷入失败"}`,
      ]);
      setFlashExitCode(-1);
    } finally {
      setFlashing(false);
    }
  }

  const currentEntry = archive?.entries.find((e) => e.name === activeFile);

  async function copyContent(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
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

      {/* Flat Filter Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索机型、芯片（如 8 Elite / 9400）、编号 m001..."
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="按品牌筛选"
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="ALL">全部品牌（{brands.length}）</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={osFilter}
              onChange={(e) => setOsFilter(e.target.value)}
              aria-label="按系统筛选"
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="ALL">全部系统（{osList.length}）</option>
              {osList.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div className="text-right font-mono text-xs text-slate-400 tabular-nums md:col-span-1">
            {filtered.length}/{items.length}
          </div>
        </div>
      </div>

      {/* Module Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0F172A] p-4 transition hover:border-slate-700"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-blue-400 tabular-nums">
                  {item.id}.zip
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {item.ver}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0 text-slate-400" />
                <h3 className="truncate text-sm font-semibold text-slate-100">
                  {item.model}
                </h3>
              </div>

              <div className="mt-1.5 truncate text-xs text-slate-400">
                {item.brand} · {item.platform} {item.chip} · {item.os}
              </div>

              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {item.desc}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <button
                type="button"
                onClick={() => void openModule(item)}
                className="text-xs font-medium text-slate-300 whitespace-nowrap hover:text-white"
              >
                {inApk ? "查看 / 一键刷入" : "预览配置参数"}
              </button>
              <button
                type="button"
                onClick={() => void handleDownload(item.id)}
                disabled={downloadingId === item.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition hover:bg-blue-500 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingId === item.id
                  ? "保存中..."
                  : inApk
                    ? "保存到手机"
                    : "下载模块"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Module Preview & Root Flash Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!flashing) setSelectedItem(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0F172A] shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileArchive className="h-5 w-5 shrink-0 text-blue-400" />
                    <h3 className="truncate text-sm font-semibold text-slate-100">
                      {selectedItem.model} · {selectedItem.id}.zip
                    </h3>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {selectedItem.brand} · {selectedItem.platform} {selectedItem.chip} · {selectedItem.os}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {inApk && (
                    <button
                      type="button"
                      onClick={() => void handleFlashModule(selectedItem)}
                      disabled={flashing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {flashing
                        ? "刷入中..."
                        : hasRoot
                          ? "Root 一键刷入"
                          : "尝试 Root 刷入"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDownload(selectedItem.id)}
                    disabled={downloadingId === selectedItem.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingId === selectedItem.id
                      ? "保存中..."
                      : inApk
                        ? "保存到手机"
                        : "下载 ZIP"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!flashing) setSelectedItem(null);
                    }}
                    aria-label="关闭弹窗"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {flashLogs.length > 0 && (
                <div className="border-b border-slate-800 bg-[#0B1120] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-200">
                      <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                      模块刷入输出 {flashExitCode !== null ? `(退出码: ${flashExitCode})` : ""}
                    </span>
                    {flashExitCode === 0 && (
                      <button
                        type="button"
                        onClick={() => rebootApkDevice()}
                        className="inline-flex items-center gap-1 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-500"
                      >
                        <Power className="h-3 w-3" />
                        立即重启生效
                      </button>
                    )}
                  </div>
                  <pre className="max-h-36 overflow-auto font-mono text-[11px] leading-relaxed text-slate-300">
                    {flashLogs.join("\n")}
                  </pre>
                </div>
              )}

              <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                {loadingArchive ? (
                  <div className="flex flex-1 items-center justify-center py-16 text-sm text-slate-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-400" />
                    正在读取 {selectedItem.id}.zip ...
                  </div>
                ) : archiveError ? (
                  <div className="flex flex-1 items-center justify-center py-16 text-sm text-rose-400">
                    读取失败：{archiveError}
                  </div>
                ) : archive ? (
                  <>
                    <div className="w-full shrink-0 border-b border-slate-800 bg-[#0B1120] p-3 md:w-56 md:border-b-0 md:border-r">
                      <div className="mb-2 px-2 font-mono text-[11px] text-slate-400 tabular-nums">
                        {archive.entries.length} 个文件 ·{" "}
                        {(archive.sizeBytes / 1024).toFixed(1)} KB
                      </div>
                      <div className="flex flex-row gap-1 overflow-x-auto md:flex-col">
                        {archive.entries.map((entry) => (
                          <button
                            key={entry.name}
                            type="button"
                            onClick={() => setActiveFile(entry.name)}
                            className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                              activeFile === entry.name
                                ? "bg-slate-800 text-slate-100"
                                : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate font-mono">
                              <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                              {entry.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                              {entry.size}B
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col bg-[#0B1120]">
                      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
                        <span className="font-mono text-xs text-slate-300">
                          {currentEntry?.name}
                        </span>
                        {currentEntry && (
                          <button
                            type="button"
                            onClick={() => copyContent(currentEntry.content)}
                            className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                已复制
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                复制内容
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                        {currentEntry?.content ?? ""}
                      </pre>
                    </div>
                  </>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
