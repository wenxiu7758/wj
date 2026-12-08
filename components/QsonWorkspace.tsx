"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUpCircle,
  Bot,
  Cpu,
  Download,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Rocket,
  Smartphone,
  Terminal,
  X,
} from "lucide-react";
import type {
  CleanScriptInfo,
  ManifestSummary,
  SpoofCatalogItem,
} from "@/lib/apk-reader";
import {
  checkApkRoot,
  getApkDeviceId,
  getApkVersionInfo,
  isApkClient,
} from "@/lib/apk-bridge";
import {
  fetchApkReleaseStatus,
  getAuthStatus,
  setSessionToken,
  type AuthStatusPayload,
  type SessionInfo,
} from "@/lib/client-api";
import AuthGate from "./AuthGate";
import DeviceSpoofPanel from "./DeviceSpoofPanel";
import CleanScriptsPanel from "./CleanScriptsPanel";
import TelegramAdminPanel from "./TelegramAdminPanel";
import BuildDeployPanel from "./BuildDeployPanel";
import FileExplorerPanel from "./FileExplorerPanel";
import ManifestPanel from "./ManifestPanel";

type SectionId = "spoof" | "scripts" | "admin" | "resources";
type ResourceSubTab = "deploy" | "files" | "manifest";

const SECTION_META: Record<
  SectionId,
  { title: string; subtitle: string }
> = {
  spoof: {
    title: "机型伪装模块库",
    subtitle: "按品牌、芯片或系统筛选 174 款 Magisk / KernelSU 机型配置，支持在线查看与鉴权下载 ZIP",
  },
  scripts: {
    title: "游戏超级清理脚本",
    subtitle: "支持一键复制、下载 .sh 源码并在安全沙箱中预览 6 阶段执行流程",
  },
  admin: {
    title: "Telegram Bot 与授权管理",
    subtitle: "管理 Bot Webhook、审批/撤销 Telegram 用户 ID、委任二级管理员并签发一次性授权码",
  },
  resources: {
    title: "APK 构建与仓库资源",
    subtitle: "下载最新签名 APK、浏览全量 decoded_res 文件及 AndroidManifest 清单详情",
  },
};

export default function QsonWorkspace({
  manifest,
  catalog,
  scripts,
  counts,
}: {
  manifest: ManifestSummary;
  catalog: SpoofCatalogItem[];
  scripts: CleanScriptInfo[];
  counts: {
    spoofModules: number;
    cleanScripts: number;
    totalDecodedFiles: number;
    totalDecodedBytes: number;
  };
}) {
  const [authStatus, setAuthStatus] = useState<AuthStatusPayload | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>("spoof");
  const [resourceSubTab, setResourceSubTab] = useState<ResourceSubTab>("deploy");
  const [isAndroidApk, setIsAndroidApk] = useState(false);
  const [hasRoot, setHasRoot] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [apkVersion, setApkVersion] = useState<{
    versionCode: number;
    versionName: string;
  } | null>(null);
  const [updateBanner, setUpdateBanner] = useState<{
    title: string;
    downloadUrl: string;
    sizeMb: string;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam === "spoof" || tabParam === "scripts") {
      setActiveSection(tabParam);
    } else if (tabParam === "admin") {
      setActiveSection("admin");
    } else if (
      tabParam === "files" ||
      tabParam === "manifest" ||
      tabParam === "deploy"
    ) {
      setActiveSection("resources");
      setResourceSubTab(tabParam);
    }

    if (isApkClient()) {
      setIsAndroidApk(true);
      setDeviceId(getApkDeviceId());
      setHasRoot(checkApkRoot());
      setApkVersion(getApkVersionInfo());
    }

    void getAuthStatus().then(setAuthStatus);
  }, []);

  useEffect(() => {
    if (!session || !isAndroidApk) return;
    let cancelled = false;
    void fetchApkReleaseStatus()
      .then((rel) => {
        if (cancelled || !rel?.hasRelease || !rel.apkAssets?.length) return;
        const asset = rel.apkAssets[0] as {
          name: string;
          size: number;
          downloadUrl: string;
        };
        const titleStr = String(rel.releaseName || rel.tagName || "");
        const buildMatch =
          titleStr.match(/\(build\s+(\d+)\)/i) ||
          asset.name.match(/-v[\d.]+-(\d+)-signed\.apk/i);
        const remoteCode = buildMatch ? Number(buildMatch[1]) : 0;
        const localCode = apkVersion?.versionCode || 0;
        if (localCode > 0 && remoteCode > localCode && asset.downloadUrl) {
          setUpdateBanner({
            title: titleStr || rel.tagName || "新版本",
            downloadUrl: asset.downloadUrl,
            sizeMb: (asset.size / 1024 / 1024).toFixed(2),
          });
        }
      })
      .catch(() => {
        // ignore network errors during background update check
      });
    return () => {
      cancelled = true;
    };
  }, [session, isAndroidApk, apkVersion]);

  function handleLogout() {
    setSessionToken(null);
    setSession(null);
    setUpdateBanner(null);
    setActiveSection("spoof");
  }

  if (!authStatus) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1120] text-sm text-slate-400">
        正在初始化安全连接...
      </div>
    );
  }

  if (!session) {
    return (
      <AuthGate
        appName={manifest.appName}
        versionName={manifest.versionName}
        authStatus={authStatus}
        isAndroidApk={isAndroidApk}
        deviceId={deviceId}
        onAuthenticated={(newSession, refreshed) => {
          setSession(newSession);
          if (refreshed) setAuthStatus(refreshed);
          if (newSession.isAdmin && activeSection === "admin") {
            setActiveSection("admin");
          }
        }}
      />
    );
  }

  const navItems: Array<{
    id: SectionId;
    label: string;
    count?: string;
    icon: typeof Cpu;
    adminOnly?: boolean;
  }> = [
    {
      id: "spoof",
      label: "机型伪装",
      count: String(counts.spoofModules),
      icon: Cpu,
    },
    {
      id: "scripts",
      label: "游戏清理",
      count: String(counts.cleanScripts),
      icon: Terminal,
    },
    {
      id: "admin",
      label: "Telegram 授权",
      icon: Bot,
      adminOnly: true,
    },
    {
      id: "resources",
      label: "APK 与文件",
      count: String(counts.totalDecodedFiles),
      icon: Package,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || session.isAdmin);
  const currentSection =
    activeSection === "admin" && !session.isAdmin ? "spoof" : activeSection;
  const meta = SECTION_META[currentSection];

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-[#0B1120]">
            <Image
              src="/images/ic_launcher.png"
              alt={manifest.appName}
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-100">
              {manifest.appName}
            </div>
            <div className="truncate font-mono text-[11px] text-slate-400 tabular-nums">
              v{manifest.versionName} · 8833.cc.cd
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1 p-3" aria-label="功能导航">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = currentSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-blue-600/15 text-blue-400"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.count && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Session Footer */}
      <div className="border-t border-slate-800 p-4 text-xs">
        <div className="space-y-1">
          <div className="font-medium text-slate-200">
            {session.isAdmin ? "管理员会话" : "已授权用户"}
          </div>
          <div className="truncate font-mono text-[11px] text-slate-400 tabular-nums">
            {session.tgId ? `TG ID: ${session.tgId}` : "后台密码认证"}
          </div>
          {session.expiresAt && (
            <div className="font-mono text-[11px] text-slate-500 tabular-nums">
              到期：{new Date(session.expiresAt).toLocaleDateString("zh-CN")}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 whitespace-nowrap transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          退出登录
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-800 bg-[#0F172A] lg:block">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="h-full w-64 border-r border-slate-800 bg-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="关闭菜单"
                className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarBody}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-8 border-b border-slate-800 bg-[#0B1120]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="打开导航"
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-100">
                {meta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4 text-xs text-slate-400">
            {isAndroidApk && (
              <span className="inline-flex items-center gap-1.5 font-mono text-emerald-400 whitespace-nowrap">
                <Smartphone className="h-3.5 w-3.5" />
                {hasRoot ? "APK · Root 已就绪" : "APK 客户端"}
              </span>
            )}
            {session.previewMode && (
              <span className="font-mono text-amber-300 whitespace-nowrap">
                本地预览模式
              </span>
            )}
            {session.isAdmin && currentSection !== "admin" && (
              <button
                type="button"
                onClick={() => setActiveSection("admin")}
                className="hidden rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap hover:bg-slate-800 sm:inline-flex"
              >
                授权管理
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {updateBanner && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-500/40 bg-blue-600/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 text-blue-100">
                <ArrowUpCircle className="h-4 w-4 shrink-0 text-blue-400" />
                <span>
                  发现新版 APK：<strong>{updateBanner.title}</strong> ({updateBanner.sizeMb} MB)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={updateBanner.downloadUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white whitespace-nowrap hover:bg-blue-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  立即更新
                </a>
                <button
                  type="button"
                  onClick={() => setUpdateBanner(null)}
                  className="rounded px-2 py-1 text-slate-400 hover:text-slate-100"
                >
                  忽略
                </button>
              </div>
            </div>
          )}
          <motion.div
            key={currentSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
          >
            {currentSection === "spoof" && <DeviceSpoofPanel items={catalog} />}
            {currentSection === "scripts" && <CleanScriptsPanel scripts={scripts} />}
            {currentSection === "admin" && session.isAdmin && (
              <TelegramAdminPanel />
            )}
            {currentSection === "resources" && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
                  <button
                    type="button"
                    onClick={() => setResourceSubTab("deploy")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition ${
                      resourceSubTab === "deploy"
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    APK 下载与部署
                  </button>
                  <button
                    type="button"
                    onClick={() => setResourceSubTab("files")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition ${
                      resourceSubTab === "files"
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    全量文件浏览器
                  </button>
                  <button
                    type="button"
                    onClick={() => setResourceSubTab("manifest")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition ${
                      resourceSubTab === "manifest"
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Manifest 清单
                  </button>
                </div>

                {resourceSubTab === "deploy" && <BuildDeployPanel />}
                {resourceSubTab === "files" && <FileExplorerPanel />}
                {resourceSubTab === "manifest" && (
                  <ManifestPanel manifest={manifest} counts={counts} />
                )}
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
