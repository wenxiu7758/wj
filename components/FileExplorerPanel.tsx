"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronRight,
  Copy,
  File,
  FileWarning,
  Folder,
  Loader2,
  Search,
  AlertCircle,
} from "lucide-react";
import type { RepoEntry } from "@/lib/apk-reader";
import {
  fetchDirectoryEntries,
  fetchRepoFileContent,
  fetchSearchFiles,
  type FileDataPayload,
} from "@/lib/client-api";

export default function FileExplorerPanel() {
  const [currentPath, setCurrentPath] = useState("decoded_res");
  const [entries, setEntries] = useState<RepoEntry[]>([]);
  const [loadingDir, setLoadingDir] = useState(true);
  const [selectedFile, setSelectedFile] = useState<FileDataPayload | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<RepoEntry[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadDir(dirPath: string) {
    setLoadingDir(true);
    setErrorMsg(null);
    setSearchResults(null);
    try {
      const data = await fetchDirectoryEntries(dirPath);
      setCurrentPath(data.currentPath);
      setEntries(data.entries);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "读取目录失败");
    } finally {
      setLoadingDir(false);
    }
  }

  async function openFile(filePath: string) {
    setLoadingFile(true);
    setErrorMsg(null);
    try {
      const data = await fetchRepoFileContent(filePath);
      setSelectedFile(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "读取文件失败");
    } finally {
      setLoadingFile(false);
    }
  }

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setLoadingDir(true);
    setErrorMsg(null);
    try {
      const matches = await fetchSearchFiles(q);
      setSearchResults(matches);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "搜索失败");
    } finally {
      setLoadingDir(false);
    }
  }

  useEffect(() => {
    void loadDir("decoded_res");
    void openFile("decoded_res/AndroidManifest.xml");
  }, []);

  function goUp() {
    if (currentPath === "." || !currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    void loadDir(parts.length > 0 ? parts.join("/") : ".");
  }

  async function copyContent(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  }

  const displayedEntries = searchResults ?? entries;

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#0F172A] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            全量解码文件浏览器
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            实时读取 <code className="font-mono text-slate-300">decoded_res/</code> 内的 Manifest、Assets、Res 与 Smali 源码。
          </p>
        </div>

        <form onSubmit={runSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索文件名或路径..."
              className="w-56 rounded-lg border border-slate-700 bg-[#0B1120] py-1.5 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-blue-500"
          >
            搜索
          </button>
          {searchResults && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchResults(null);
              }}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
            >
              清除
            </button>
          )}
        </form>
      </div>

      <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] lg:grid-cols-12">
        <div className="flex flex-col border-b border-slate-800 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#0B1120]/70 px-4 py-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto font-mono text-xs text-slate-300">
              {searchResults ? (
                <span>搜索结果 ({searchResults.length})</span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => loadDir(".")}
                    className="hover:text-white"
                  >
                    root
                  </button>
                  {currentPath !== "." &&
                    currentPath.split("/").map((seg, idx, arr) => {
                      const target = arr.slice(0, idx + 1).join("/");
                      return (
                        <span key={target} className="flex items-center gap-1">
                          <ChevronRight className="h-3 w-3 text-slate-500" />
                          <button
                            type="button"
                            onClick={() => loadDir(target)}
                            className="hover:text-white"
                          >
                            {seg}
                          </button>
                        </span>
                      );
                    })}
                </>
              )}
            </div>
            {!searchResults && currentPath !== "." && (
              <button
                type="button"
                onClick={goUp}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 whitespace-nowrap hover:bg-slate-800"
              >
                <ArrowUp className="h-3 w-3" />
                上级
              </button>
            )}
          </div>

          <div className="max-h-[500px] flex-1 divide-y divide-slate-800/70 overflow-y-auto">
            {loadingDir ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-400" />
                正在加载目录...
              </div>
            ) : displayedEntries.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                空目录或无匹配文件
              </div>
            ) : (
              displayedEntries.map((entry) => (
                <button
                  key={entry.path}
                  type="button"
                  onClick={() => {
                    if (entry.type === "dir") {
                      void loadDir(entry.path);
                    } else {
                      void openFile(entry.path);
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition ${
                    selectedFile?.path === entry.path
                      ? "bg-slate-800 text-slate-100"
                      : "text-slate-300 hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {entry.type === "dir" ? (
                      <Folder className="h-4 w-4 shrink-0 text-blue-400" />
                    ) : (
                      <File className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-mono">{entry.name}</div>
                      {searchResults && (
                        <div className="truncate text-[10px] text-slate-500">
                          {entry.path}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                    {entry.type === "dir"
                      ? "DIR"
                      : entry.size >= 1024
                        ? `${(entry.size / 1024).toFixed(1)} KB`
                        : `${entry.size} B`}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col bg-[#0B1120] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#0F172A] px-4 py-2.5">
            <span className="truncate font-mono text-xs text-slate-300">
              {selectedFile ? selectedFile.path : "未选择文件"}
            </span>
            {selectedFile && !selectedFile.isBinary && selectedFile.content !== null && (
              <button
                type="button"
                onClick={() => copyContent(selectedFile.content || "")}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 whitespace-nowrap hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    复制
                  </>
                )}
              </button>
            )}
          </div>

          <div className="max-h-[500px] flex-1 overflow-auto">
            {loadingFile ? (
              <div className="flex items-center justify-center py-16 text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-400" />
                正在读取文件...
              </div>
            ) : !selectedFile ? (
              <div className="py-16 text-center text-xs text-slate-400">
                在左侧点击任意文件即可查看内容
              </div>
            ) : selectedFile.isBinary ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-xs text-slate-400">
                <FileWarning className="h-8 w-8 text-slate-500" />
                <div className="font-mono text-slate-200">{selectedFile.name}</div>
                <div>
                  二进制文件 ({selectedFile.ext || "binary"}) ·{" "}
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </div>
              </div>
            ) : (
              <div>
                {selectedFile.truncated && (
                  <div className="border-b border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
                    文件较大，当前仅展示前 180 KB 内容。
                  </div>
                )}
                <pre className="p-4 font-mono text-xs leading-relaxed text-slate-200">
                  {selectedFile.content}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
